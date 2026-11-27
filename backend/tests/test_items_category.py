from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from backend.database import Base, get_db
from backend.main import app

test_engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def override_get_db() -> Generator[Session, None, None]:
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture
def client() -> Generator[TestClient, None, None]:
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.pop(get_db, None)


def _auth_headers(client: TestClient) -> dict[str, str]:
    client.post(
        "/auth/register",
        json={"email": "jen@example.com", "password": "password123"},
    )
    login = client.post(
        "/auth/login",
        json={"email": "jen@example.com", "password": "password123"},
    )
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def test_US_15_T_1_AC2_post_items_defaults_to_fridge_and_normalizes_valid_categories(
    client: TestClient,
) -> None:
    headers = _auth_headers(client)

    default_resp = client.post("/items", json={"name": "Milk"}, headers=headers)
    fridge_resp = client.post(
        "/items", json={"name": "Yogurt", "category": "FRIDGE"}, headers=headers
    )
    freezer_resp = client.post(
        "/items", json={"name": "Peas", "category": "Freezer"}, headers=headers
    )

    assert default_resp.status_code == 201
    assert default_resp.json()["category"] == "fridge"
    assert fridge_resp.status_code == 201
    assert fridge_resp.json()["category"] == "fridge"
    assert freezer_resp.status_code == 201
    assert freezer_resp.json()["category"] == "freezer"


@pytest.mark.parametrize("bad_category", ["unknown", "UNKNOWN", "pantry", ""])
def test_US_15_T_1_AC2_post_items_rejects_unknown_or_invalid_category(
    client: TestClient, bad_category: str
) -> None:
    headers = _auth_headers(client)

    response = client.post(
        "/items",
        json={"name": "Soup", "category": bad_category},
        headers=headers,
    )

    assert response.status_code == 400
    assert response.json() == {"detail": "Category must be fridge or freezer."}
    assert client.get("/items", headers=headers).json() == []


def test_US_15_T_1_AC2_post_items_batch_defaults_to_fridge_and_rejects_unknown(
    client: TestClient,
) -> None:
    headers = _auth_headers(client)

    ok_resp = client.post(
        "/items/batch",
        json=[{"name": "Milk"}, {"name": "Peas", "category": "FREEZER"}],
        headers=headers,
    )
    assert ok_resp.status_code == 201
    assert [item["category"] for item in ok_resp.json()] == ["fridge", "freezer"]

    bad_resp = client.post(
        "/items/batch",
        json=[
            {"name": "Eggs", "category": "fridge"},
            {"name": "Mystery Soup", "category": "unknown"},
        ],
        headers=headers,
    )

    assert bad_resp.status_code == 400
    assert bad_resp.json() == {"detail": "Category must be fridge or freezer."}
    listed = client.get("/items", headers=headers).json()
    assert [item["name"] for item in listed] == ["Milk", "Peas"]
