import os
from collections.abc import Generator
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import jwt
import pytest
from fastapi.testclient import TestClient
from httpx import Response
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from backend.database import Base, get_db
from backend.main import app

# One in-memory SQLite database shared by every request in a test.
# Only get_db is overridden: these tests use real tokens, never a stand-in user.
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


def token_for(client: TestClient, email: str) -> str:
    """Register an account and log in; return its access token."""
    client.post("/auth/register", json={"email": email, "password": "password123"})
    response = client.post("/auth/login", json={"email": email, "password": "password123"})
    return response.json()["access_token"]


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def item_names(client: TestClient, token: str) -> list[str]:
    response = client.get("/items", headers=auth(token))
    assert response.status_code == 200
    return [item["name"] for item in response.json()]


def test_US_1_T_11_AC1_each_user_lists_only_their_items(client: TestClient) -> None:
    sam = token_for(client, "sam@example.com")
    alex = token_for(client, "alex@example.com")

    client.post("/items", json={"name": "Milk"}, headers=auth(sam))
    client.post("/items", json={"name": "Eggs"}, headers=auth(alex))

    assert item_names(client, sam) == ["Milk"]
    assert item_names(client, alex) == ["Eggs"]


def test_US_1_T_11_AC2_created_items_belong_to_the_token_user(client: TestClient) -> None:
    sam = token_for(client, "sam@example.com")
    alex = token_for(client, "alex@example.com")

    client.post("/items", json={"name": "Milk"}, headers=auth(sam))
    client.post("/items/batch", json=[{"name": "Yogurt", "quantity": 2}], headers=auth(sam))

    assert sorted(item_names(client, sam)) == ["Milk", "Yogurt", "Yogurt"]
    assert item_names(client, alex) == []


def test_US_1_T_11_AC3_cannot_patch_or_delete_another_users_item(client: TestClient) -> None:
    sam = token_for(client, "sam@example.com")
    alex = token_for(client, "alex@example.com")
    milk_id = client.post("/items", json={"name": "Milk"}, headers=auth(sam)).json()["id"]

    patched = client.patch(f"/items/{milk_id}", json={"opened_date": "2026-11-20"}, headers=auth(alex))
    deleted = client.delete(f"/items/{milk_id}", headers=auth(alex))

    assert patched.status_code == 404
    assert patched.json() == {"detail": "Item not found"}
    assert deleted.status_code == 404
    assert deleted.json() == {"detail": "Item not found"}
    sams_items = client.get("/items", headers=auth(sam)).json()
    assert [(item["name"], item["opened_date"]) for item in sams_items] == [("Milk", None)]


# Every /items and /products endpoint, with a body where it needs one.
GUARDED = [
    ("GET", "/items", None),
    ("POST", "/items", {"name": "Milk"}),
    ("POST", "/items/batch", [{"name": "Milk"}]),
    ("PATCH", "/items/1", {"opened_date": "2026-11-20"}),
    ("DELETE", "/items/1", None),
    ("GET", "/products/123", None),
]


def assert_not_authenticated(response: Response) -> None:
    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"
    assert response.json() == {"detail": "Not authenticated"}


def _signed(claims: dict[str, object], key: str | None = None) -> str:
    return jwt.encode(claims, key or os.environ["SECRET_KEY"], algorithm="HS256")


def _in(hours: float) -> datetime:
    return datetime.now(timezone.utc) + timedelta(hours=hours)


@pytest.mark.parametrize(("method", "path", "body"), GUARDED)
def test_US_1_T_11_AC4_requests_without_a_token_are_refused(
    client: TestClient, method: str, path: str, body: object
) -> None:
    # The product lookup must be refused before it ever reaches Open Food Facts.
    with patch("backend.main.fetch_open_food_facts_product") as lookup:
        response = client.request(method, path, json=body)

    assert_not_authenticated(response)
    lookup.assert_not_called()


@pytest.mark.parametrize(
    "authorization",
    [
        "Bearer nonsense",
        "Basic abc",
        "Bearer ",
        "Bearer " + _signed({"sub": "1", "exp": _in(1)}, key="a-different-secret-key-of-32-bytes"),
        "Bearer " + _signed({"sub": "1", "exp": _in(-1)}),
        "Bearer " + _signed({"sub": "999", "exp": _in(1)}),
    ],
    ids=["garbage", "not-bearer", "empty", "wrong-key", "expired", "unknown-user"],
)
def test_US_1_T_11_AC5_bad_tokens_are_refused(client: TestClient, authorization: str) -> None:
    token_for(client, "sam@example.com")  # user 1 exists, so only the token is wrong

    response = client.get("/items", headers={"Authorization": authorization})

    assert_not_authenticated(response)


def test_US_1_T_11_AC5_refused_post_adds_no_rows(client: TestClient) -> None:
    sam = token_for(client, "sam@example.com")

    single = client.post("/items", json={"name": "Milk"}, headers=auth("nonsense"))
    batch = client.post("/items/batch", json=[{"name": "Milk"}], headers=auth("nonsense"))

    assert_not_authenticated(single)
    assert_not_authenticated(batch)
    assert item_names(client, sam) == []


def test_US_1_T_11_AC6_auth_endpoints_need_no_token(client: TestClient) -> None:
    registered = client.post("/auth/register", json={"email": "sam@example.com", "password": "password123"})
    logged_in = client.post("/auth/login", json={"email": "sam@example.com", "password": "password123"})

    assert registered.status_code == 201
    assert logged_in.status_code == 200
