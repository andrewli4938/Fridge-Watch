import os
from datetime import datetime, timedelta, timezone

import jwt
import pytest

from backend.auth import create_access_token, hash_password, read_access_token, verify_password


def test_US_1_T_10_AC3_create_access_token_claims() -> None:
    token = create_access_token(7)

    claims = jwt.decode(token, os.environ["SECRET_KEY"], algorithms=["HS256"])
    assert claims["sub"] == "7"
    expected_exp = datetime.now(timezone.utc) + timedelta(hours=24)
    assert abs(claims["exp"] - expected_exp.timestamp()) < 60


def test_US_1_T_10_AC3_create_access_token_rejects_wrong_key() -> None:
    token = create_access_token(7)

    with pytest.raises(jwt.InvalidSignatureError):
        jwt.decode(token, "a-different-secret-key-of-32-bytes", algorithms=["HS256"])


def test_US_1_T_10_AC3_create_access_token_needs_secret_key(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("SECRET_KEY")

    with pytest.raises(RuntimeError):
        create_access_token(7)


def test_US_1_T_10_AC4_verify_password_matches_only_the_right_password() -> None:
    stored = hash_password("password123")

    assert verify_password("password123", stored) is True
    assert verify_password("password124", stored) is False
    assert verify_password("Password123", stored) is False
    # The password is checked as typed, never trimmed.
    assert verify_password(" password123", stored) is False


def _signed_token(claims: dict[str, object], key: str | None = None) -> str:
    """A token signed like a real one, with exactly the given claims."""
    return jwt.encode(claims, key or os.environ["SECRET_KEY"], algorithm="HS256")


def _in(hours: float) -> datetime:
    return datetime.now(timezone.utc) + timedelta(hours=hours)


def test_US_1_T_11_AC5_read_access_token_returns_user_id() -> None:
    assert read_access_token(create_access_token(7)) == 7


def test_US_1_T_11_AC5_read_access_token_rejects_wrong_key() -> None:
    token = _signed_token({"sub": "7", "exp": _in(1)}, key="a-different-secret-key-of-32-bytes")

    assert read_access_token(token) is None


def test_US_1_T_11_AC5_read_access_token_rejects_expired() -> None:
    expired = _signed_token({"sub": "7", "exp": datetime.now(timezone.utc) - timedelta(seconds=1)})

    assert read_access_token(expired) is None


def test_US_1_T_11_AC5_read_access_token_rejects_malformed() -> None:
    assert read_access_token("nonsense") is None
    assert read_access_token("") is None


def test_US_1_T_11_AC5_read_access_token_rejects_bad_claims() -> None:
    assert read_access_token(_signed_token({"exp": _in(1)})) is None
    assert read_access_token(_signed_token({"sub": "abc", "exp": _in(1)})) is None
    assert read_access_token(_signed_token({"sub": "7"})) is None


def test_US_1_T_11_AC5_read_access_token_needs_secret_key(monkeypatch: pytest.MonkeyPatch) -> None:
    token = create_access_token(7)
    monkeypatch.delenv("SECRET_KEY")

    with pytest.raises(RuntimeError):
        read_access_token(token)
