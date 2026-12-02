from collections.abc import Generator
from typing import Any

import pytest
from fastapi.testclient import TestClient
from google.auth.exceptions import GoogleAuthError
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

import backend.auth
import backend.main
from backend.auth import read_access_token
from backend.database import Base, get_db
from backend.main import app
from backend.models import User

# One in-memory SQLite database shared by every request in a test.
test_engine = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

REFUSED = {"detail": "Could not verify Google sign-in."}


def override_get_db() -> Generator[Session, None, None]:
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> Generator[TestClient, None, None]:
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "test-client-id")
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    app.dependency_overrides[get_db] = override_get_db
    yield TestClient(app)
    app.dependency_overrides.pop(get_db, None)


def fake_google(monkeypatch: pytest.MonkeyPatch, result: dict[str, Any] | Exception) -> list[tuple]:
    """Stand in for Google's check, so no test calls the network. Returns the calls it received."""
    calls: list[tuple] = []

    def verify(credential: str, request: object, audience: str, **options: Any) -> dict[str, Any]:
        calls.append((credential, audience, options))
        if isinstance(result, Exception):
            raise result
        return result

    monkeypatch.setattr(backend.auth.id_token, "verify_oauth2_token", verify)
    return calls


def users() -> list[User]:
    with TestingSessionLocal() as db:
        return db.query(User).all()


SAM = {"email": "Sam@Gmail.com", "email_verified": True, "name": "Sam"}


def test_US_1_T_15_AC1_new_google_user_is_created_and_signed_in(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    fake_google(monkeypatch, SAM)

    response = client.post("/auth/google", json={"credential": "google-token"})

    assert response.status_code == 200
    body = response.json()
    assert body["token_type"] == "bearer"
    [user] = users()
    assert read_access_token(body["access_token"]) == user.id
    assert user.email == "sam@gmail.com"
    assert user.name == "Sam"
    assert user.password_hash is None


def test_US_1_T_15_AC1_google_user_without_a_profile_name_gets_no_name(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    fake_google(monkeypatch, {"email": "sam@gmail.com", "email_verified": True})

    assert client.post("/auth/google", json={"credential": "google-token"}).status_code == 200

    [user] = users()
    assert user.name is None


def test_US_1_T_15_AC1_checks_the_token_against_the_client_id(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    calls = fake_google(monkeypatch, SAM)

    client.post("/auth/google", json={"credential": "google-token"})

    assert calls == [("google-token", "test-client-id", {"clock_skew_in_seconds": 10})]


@pytest.mark.parametrize(
    ("body", "google_result"),
    [
        ({}, SAM),
        ({"credential": ""}, SAM),
        ({"credential": "forged"}, ValueError("Token used too late")),
        ({"credential": "forged"}, GoogleAuthError("Wrong issuer.")),
        ({"credential": "google-token"}, {**SAM, "email_verified": False}),
        ({"credential": "google-token"}, {"email_verified": True, "name": "Sam"}),
    ],
    ids=["missing", "empty", "refused-by-google", "wrong-issuer", "unverified-email", "no-email"],
)
def test_US_1_T_15_AC2_refuses_bad_google_sign_ins(
    client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
    body: dict[str, str],
    google_result: dict[str, Any] | Exception,
) -> None:
    fake_google(monkeypatch, google_result)

    response = client.post("/auth/google", json=body)

    assert response.status_code == 401
    assert response.json() == REFUSED
    assert users() == []


def test_US_1_T_15_AC2_refuses_when_google_is_not_configured(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.delenv("GOOGLE_CLIENT_ID")
    fake_google(monkeypatch, SAM)

    response = client.post("/auth/google", json={"credential": "google-token"})

    assert response.status_code == 401
    assert response.json() == REFUSED
    assert users() == []


def google_user_id(client: TestClient) -> int:
    response = client.post("/auth/google", json={"credential": "google-token"})
    assert response.status_code == 200
    return read_access_token(response.json()["access_token"])


def test_US_1_T_15_AC3_second_google_sign_in_reaches_the_same_account(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    fake_google(monkeypatch, SAM)

    first = google_user_id(client)
    second = google_user_id(client)

    assert first == second
    assert len(users()) == 1


def test_US_1_T_15_AC4_google_reaches_an_existing_password_account_and_keeps_its_name(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    registered = client.post(
        "/auth/register", json={"email": "sam@gmail.com", "password": "password123", "name": "Samuel"}
    ).json()
    [before] = users()
    fake_google(monkeypatch, {"email": "SAM@gmail.com", "email_verified": True, "name": "Sam"})

    assert google_user_id(client) == registered["id"]

    [after] = users()
    assert after.name == "Samuel"
    assert after.password_hash == before.password_hash
    login = client.post("/auth/login", json={"email": "sam@gmail.com", "password": "password123"})
    assert login.status_code == 200


def test_US_1_T_15_AC4_google_fills_in_a_missing_name(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    client.post("/auth/register", json={"email": "sam@gmail.com", "password": "password123"})
    fake_google(monkeypatch, {"email": "sam@gmail.com", "email_verified": True, "name": "Sam"})

    google_user_id(client)

    [user] = users()
    assert user.name == "Sam"


def test_US_1_T_15_AC4_google_reaches_a_password_account_on_a_workspace_domain(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    registered = client.post(
        "/auth/register", json={"email": "sam@company.com", "password": "password123"}
    ).json()
    fake_google(monkeypatch, {"email": "sam@company.com", "email_verified": True, "hd": "company.com"})

    assert google_user_id(client) == registered["id"]


def test_US_1_T_15_AC4_google_refuses_a_password_account_google_does_not_own(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    # Not Gmail and no hd: Google verified the address once but does not host it, so the
    # Google account may no longer belong to the owner of the mailbox.
    client.post("/auth/register", json={"email": "sam@company.com", "password": "password123"})
    [before] = users()
    fake_google(monkeypatch, {"email": "sam@company.com", "email_verified": True, "name": "Sam"})

    response = client.post("/auth/google", json={"credential": "google-token"})

    assert response.status_code == 401
    assert response.json() == REFUSED
    [after] = users()
    assert (after.name, after.password_hash) == (before.name, before.password_hash)


def test_US_1_T_15_AC2_refuses_when_the_account_cannot_be_created(
    client: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    # The insert fails and the account is still not found afterwards (e.g. an old SQLite
    # database whose password_hash is still NOT NULL): refuse instead of crashing.
    client.post("/auth/register", json={"email": "sam@gmail.com", "password": "password123"})
    monkeypatch.setattr(backend.main, "_find_user_by_email", lambda db, email: None)
    fake_google(monkeypatch, SAM)

    response = client.post("/auth/google", json={"credential": "google-token"})

    assert response.status_code == 401
    assert response.json() == REFUSED
