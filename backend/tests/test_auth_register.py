from collections.abc import Generator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from backend.database import Base, get_db
from backend.main import app
from backend.models import User

# One in-memory SQLite database shared by the app and the test, so the test can read
# the rows the endpoint wrote.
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


def users_with_email(email: str) -> list[User]:
    with TestingSessionLocal() as db:
        return db.query(User).filter(User.email == email).all()


def register(client: TestClient, email: str, password: str):
    return client.post("/auth/register", json={"email": email, "password": password})


def test_US_1_T_9_AC1_register_returns_201_and_normalized_email(client: TestClient) -> None:
    response = register(client, "  Sam@Example.COM ", "password123")

    assert response.status_code == 201
    body = response.json()
    assert isinstance(body["id"], int)
    assert body["email"] == "sam@example.com"
    assert len(users_with_email("sam@example.com")) == 1


DUPLICATE_DETAIL = {"detail": "An account with this email already exists."}


def test_US_1_T_9_AC2_duplicate_email_any_case_returns_409(client: TestClient) -> None:
    assert register(client, "sam@example.com", "password123").status_code == 201

    response = register(client, " SAM@Example.com ", "different-password")

    assert response.status_code == 409
    assert response.json() == DUPLICATE_DETAIL
    assert len(users_with_email("sam@example.com")) == 1


def test_US_1_T_9_AC2_concurrent_duplicate_returns_409(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    # Another request saved this email after our lookup ran: the lookup sees nothing,
    # so only the database's unique constraint can stop a second account.
    with TestingSessionLocal() as db:
        db.add(User(email="sam@example.com", password_hash="x"))
        db.commit()
    monkeypatch.setattr("backend.main._find_user_by_email", lambda db, email: None)

    response = register(client, "sam@example.com", "password123")

    assert response.status_code == 409
    assert response.json() == DUPLICATE_DETAIL
    assert len(users_with_email("sam@example.com")) == 1


@pytest.mark.parametrize("email", ["sam", "sam@", "sam@example", ""])
def test_US_1_T_9_AC3_malformed_email_returns_400(client: TestClient, email: str) -> None:
    response = register(client, email, "password123")

    assert response.status_code == 400
    assert response.json() == {"detail": "Enter a valid email address."}
    with TestingSessionLocal() as db:
        assert db.query(User).count() == 0


def test_US_1_T_9_AC4_password_length_boundary(client: TestClient) -> None:
    too_short = register(client, "sam@example.com", "1234567")

    assert too_short.status_code == 400
    assert too_short.json() == {"detail": "Password must be at least 8 characters."}
    assert users_with_email("sam@example.com") == []

    assert register(client, "sam@example.com", "12345678").status_code == 201


def test_US_1_T_9_AC5_only_hash_is_stored_and_returned(client: TestClient) -> None:
    responses = [
        register(client, "a@example.com", "password123"),
        register(client, "b@example.com", "password123"),
    ]

    for response in responses:
        assert response.status_code == 201
        assert set(response.json()) == {"id", "email"}

    hashes = [users_with_email(email)[0].password_hash for email in ("a@example.com", "b@example.com")]
    for password_hash in hashes:
        assert password_hash != "password123"
        assert "password123" not in password_hash
        assert password_hash.startswith("$argon2id$")
    assert hashes[0] != hashes[1]


def test_US_1_T_13_AC2_register_stores_trimmed_name(client: TestClient) -> None:
    response = client.post(
        "/auth/register",
        json={"email": "jen@example.com", "password": "password123", "name": "  Jen  "},
    )

    assert response.status_code == 201
    body = response.json()
    assert set(body) == {"id", "email"}
    assert body["email"] == "jen@example.com"
    assert users_with_email("jen@example.com")[0].name == "Jen"


@pytest.mark.parametrize(
    "payload",
    [
        {"email": "jen@example.com", "password": "password123"},
        {"email": "jen@example.com", "password": "password123", "name": None},
        {"email": "jen@example.com", "password": "password123", "name": ""},
        {"email": "jen@example.com", "password": "password123", "name": "   "},
    ],
    ids=["omitted", "null", "empty", "whitespace"],
)
def test_US_1_T_13_AC3_register_without_name_stores_none(
    client: TestClient, payload: dict[str, object]
) -> None:
    response = client.post("/auth/register", json=payload)

    assert response.status_code == 201
    assert set(response.json()) == {"id", "email"}
    assert users_with_email("jen@example.com")[0].name is None
