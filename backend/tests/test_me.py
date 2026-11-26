import os
from collections.abc import Generator
from datetime import datetime, timedelta, timezone

import jwt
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


def _register_and_login(
    client: TestClient, email: str, name: str | None = None
) -> tuple[int, str]:
    payload: dict[str, object] = {"email": email, "password": "password123"}
    if name is not None:
        payload["name"] = name
    registered = client.post("/auth/register", json=payload)
    assert registered.status_code == 201
    user_id = registered.json()["id"]

    logged_in = client.post(
        "/auth/login", json={"email": email, "password": "password123"}
    )
    assert logged_in.status_code == 200
    return user_id, logged_in.json()["access_token"]


def _signed(claims: dict[str, object], key: str | None = None) -> str:
    return jwt.encode(claims, key or os.environ["SECRET_KEY"], algorithm="HS256")


def _in(hours: float) -> datetime:
    return datetime.now(timezone.utc) + timedelta(hours=hours)


def test_US_1_T_13_AC4_get_me_returns_user_with_name(client: TestClient) -> None:
    user_id, token = _register_and_login(client, "jen@example.com", name="Jen")

    response = client.get("/me", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    assert response.json() == {
        "id": user_id,
        "email": "jen@example.com",
        "name": "Jen",
    }


def test_US_1_T_13_AC4_get_me_returns_null_when_name_unset(client: TestClient) -> None:
    user_id, token = _register_and_login(client, "sam@example.com")

    response = client.get("/me", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    assert response.json() == {
        "id": user_id,
        "email": "sam@example.com",
        "name": None,
    }


@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"Authorization": "Bearer nonsense"},
        {"Authorization": "Basic abc"},
        {"Authorization": "Bearer "},
        {
            "Authorization": "Bearer "
            + _signed(
                {"sub": "1", "exp": _in(1)},
                key="a-different-secret-key-of-32-bytes",
            )
        },
        {"Authorization": "Bearer " + _signed({"sub": "1", "exp": _in(-1)})},
        {"Authorization": "Bearer " + _signed({"sub": "999", "exp": _in(1)})},
    ],
    ids=[
        "missing",
        "garbage",
        "not-bearer",
        "empty",
        "wrong-key",
        "expired",
        "unknown-user",
    ],
)
def test_US_1_T_13_AC5_get_me_rejects_missing_or_invalid_token(
    client: TestClient, headers: dict[str, str]
) -> None:
    _register_and_login(client, "sam@example.com")

    response = client.get("/me", headers=headers)

    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"
    assert response.json() == {"detail": "Not authenticated"}
