import os
from collections.abc import Generator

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


def register(client: TestClient, email: str, password: str) -> Response:
    return client.post("/auth/register", json={"email": email, "password": password})


def login(client: TestClient, email: str, password: str) -> Response:
    return client.post("/auth/login", json={"email": email, "password": password})


def test_US_1_T_10_AC1_login_returns_token(client: TestClient) -> None:
    register(client, "sam@example.com", "password123")

    response = login(client, "sam@example.com", "password123")

    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"access_token", "token_type"}
    assert body["token_type"] == "bearer"
    assert isinstance(body["access_token"], str) and body["access_token"]


def test_US_1_T_10_AC2_login_normalizes_email(client: TestClient) -> None:
    register(client, "sam@example.com", "password123")

    response = login(client, "  Sam@Example.COM ", "password123")

    assert response.status_code == 200


def test_US_1_T_10_AC3_login_token_names_the_user(client: TestClient) -> None:
    user_id = register(client, "sam@example.com", "password123").json()["id"]

    token = login(client, "sam@example.com", "password123").json()["access_token"]

    claims = jwt.decode(token, os.environ["SECRET_KEY"], algorithms=["HS256"])
    assert claims["sub"] == str(user_id)


INCORRECT_LOGIN = {"detail": "Incorrect email or password."}


def test_US_1_T_10_AC4_wrong_password_is_401(client: TestClient) -> None:
    register(client, "sam@example.com", "password123")

    response = login(client, "sam@example.com", "password124")

    assert response.status_code == 401
    assert response.json() == INCORRECT_LOGIN


def test_US_1_T_10_AC4_password_is_case_sensitive(client: TestClient) -> None:
    register(client, "sam@example.com", "password123")

    response = login(client, "sam@example.com", "Password123")

    assert response.status_code == 401
    assert response.json() == INCORRECT_LOGIN


def test_US_1_T_10_AC5_unknown_email_is_401_same_body(client: TestClient) -> None:
    register(client, "sam@example.com", "password123")
    wrong_password = login(client, "sam@example.com", "password124")

    unknown_email = login(client, "nobody@example.com", "password123")

    assert unknown_email.status_code == wrong_password.status_code == 401
    assert unknown_email.json() == wrong_password.json() == INCORRECT_LOGIN


def test_US_1_T_15_AC5_google_only_account_cannot_use_password_login(client: TestClient) -> None:
    from backend.models import User

    with TestingSessionLocal() as db:
        db.add(User(email="g@gmail.com", password_hash=None))
        db.commit()

    response = login(client, "g@gmail.com", "anything123")

    # Answers like an unknown email, not a 500 from checking a password against nothing.
    assert response.status_code == 401
    assert response.json() == {"detail": "Incorrect email or password."}
