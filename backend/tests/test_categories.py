from collections.abc import Generator
from datetime import datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from backend.database import Base, get_db
from backend.expiration import DEFAULT_SHELF_LIFE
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


def _auth_headers(client: TestClient, email: str) -> dict[str, str]:
    client.post("/auth/register", json={"email": email, "password": "password123"})
    login = client.post("/auth/login", json={"email": email, "password": "password123"})
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def test_US_15_T_2_AC2_unauthenticated_categories_return_401(client: TestClient) -> None:
    for method, path, body in [
        ("GET", "/categories", None),
        ("POST", "/categories", {"name": "Crisper", "parent": "fridge"}),
        ("DELETE", "/categories/1", None),
    ]:
        response = client.request(method, path, json=body)
        assert response.status_code == 401
        assert response.headers["www-authenticate"] == "Bearer"
        assert response.json() == {"detail": "Not authenticated"}


def test_US_15_T_2_AC2_create_and_list_user_categories(client: TestClient) -> None:
    sam = _auth_headers(client, "sam@example.com")
    alex = _auth_headers(client, "alex@example.com")

    crisper = client.post(
        "/categories", json={"name": "  Crisper  ", "parent": "FRIDGE"}, headers=sam
    )
    ice_cream = client.post(
        "/categories", json={"name": "Ice Cream", "parent": "freezer"}, headers=sam
    )
    alex_crisper = client.post(
        "/categories", json={"name": "Crisper", "parent": "fridge"}, headers=alex
    )

    assert crisper.status_code == 201
    assert crisper.json()["name"] == "Crisper"
    assert crisper.json()["parent"] == "fridge"
    assert isinstance(crisper.json()["id"], int)

    assert ice_cream.status_code == 201
    assert ice_cream.json()["parent"] == "freezer"
    assert alex_crisper.status_code == 201

    sam_list = client.get("/categories", headers=sam)
    alex_list = client.get("/categories", headers=alex)
    assert sam_list.status_code == 200
    assert [c["name"] for c in sam_list.json()] == ["Crisper", "Ice Cream"]
    assert [c["name"] for c in alex_list.json()] == ["Crisper"]


def test_US_15_T_2_AC2_rejects_invalid_name_parent_and_duplicate(
    client: TestClient,
) -> None:
    sam = _auth_headers(client, "sam@example.com")

    for bad_name in ["", "   ", "a" * 31]:
        resp = client.post(
            "/categories", json={"name": bad_name, "parent": "fridge"}, headers=sam
        )
        assert resp.status_code == 400
        assert resp.json() == {"detail": "Category name must be 1 to 30 characters."}

    bad_parent = client.post(
        "/categories", json={"name": "Snacks", "parent": "pantry"}, headers=sam
    )
    assert bad_parent.status_code == 400
    assert bad_parent.json() == {"detail": "Parent category must be fridge or freezer."}

    assert (
        client.post(
            "/categories", json={"name": "Crisper", "parent": "fridge"}, headers=sam
        ).status_code
        == 201
    )
    dup = client.post(
        "/categories", json={"name": "  crisper ", "parent": "freezer"}, headers=sam
    )
    assert dup.status_code == 409
    assert dup.json() == {"detail": "A category with this name already exists."}


def test_US_15_T_2_AC3_items_with_category_id_inherit_parent_and_expiration_rules(
    client: TestClient,
) -> None:
    sam = _auth_headers(client, "sam@example.com")
    alex = _auth_headers(client, "alex@example.com")

    deep_freeze = client.post(
        "/categories", json={"name": "Deep Freeze", "parent": "freezer"}, headers=sam
    ).json()
    alex_drawer = client.post(
        "/categories", json={"name": "Alex Drawer", "parent": "fridge"}, headers=alex
    ).json()

    created = client.post(
        "/items",
        json={
            "name": "Steak",
            "category": "fridge",  # overridden by custom category's freezer parent
            "category_id": deep_freeze["id"],
            "food_type": "meat",
            "printed_expiration_date": "2026-12-01",
        },
        headers=sam,
    )
    assert created.status_code == 201
    body = created.json()
    assert body["category"] == "freezer"
    assert body["category_id"] == deep_freeze["id"]
    expected_freezer_exp = (
        datetime.now(timezone.utc).date()
        + timedelta(days=DEFAULT_SHELF_LIFE["meat"]["freezer_days"])
    ).isoformat()
    assert body["effective_expiration_date"] == expected_freezer_exp

    batch = client.post(
        "/items/batch",
        json=[{"name": "Popsicle", "category_id": deep_freeze["id"], "quantity": 2}],
        headers=sam,
    )
    assert batch.status_code == 201
    assert all(
        item["category"] == "freezer" and item["category_id"] == deep_freeze["id"]
        for item in batch.json()
    )

    for bad_id in [99999, alex_drawer["id"]]:
        bad_single = client.post(
            "/items",
            json={"name": "Bad", "category_id": bad_id},
            headers=sam,
        )
        assert bad_single.status_code == 404
        assert bad_single.json() == {"detail": "Category not found"}

        bad_batch = client.post(
            "/items/batch",
            json=[{"name": "Valid"}, {"name": "Bad", "category_id": bad_id}],
            headers=sam,
        )
        assert bad_batch.status_code == 404
        assert bad_batch.json() == {"detail": "Category not found"}

    assert len(client.get("/items", headers=sam).json()) == 3


def test_US_15_T_2_AC4_delete_category_moves_items_to_parent_and_checks_owner(
    client: TestClient,
) -> None:
    sam = _auth_headers(client, "sam@example.com")
    alex = _auth_headers(client, "alex@example.com")

    cat = client.post(
        "/categories", json={"name": "Produce", "parent": "fridge"}, headers=sam
    ).json()
    item = client.post(
        "/items",
        json={"name": "Spinach", "category_id": cat["id"]},
        headers=sam,
    ).json()

    assert client.delete(f"/categories/{cat['id']}", headers=alex).status_code == 404
    assert client.delete("/categories/99999", headers=sam).status_code == 404

    deleted = client.delete(f"/categories/{cat['id']}", headers=sam)
    assert deleted.status_code == 204
    assert client.get("/categories", headers=sam).json() == []

    items = client.get("/items", headers=sam).json()
    assert len(items) == 1
    assert items[0]["id"] == item["id"]
    assert items[0]["category"] == "fridge"
    assert items[0]["category_id"] is None
