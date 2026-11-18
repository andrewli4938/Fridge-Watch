import pytest

from backend.auth import hash_password, normalize_email, validate_registration

INVALID_EMAIL = "Enter a valid email address."
SHORT_PASSWORD = "Password must be at least 8 characters."


def test_US_1_T_9_normalize_email_trims_and_lowercases() -> None:
    assert normalize_email("  Sam@Example.COM ") == "sam@example.com"


def test_US_1_T_9_validate_registration_accepts_valid_input() -> None:
    assert validate_registration("sam@example.com", "password123") is None


@pytest.mark.parametrize(
    "email",
    [
        "",
        "sam",
        "sam@",
        "sam@example",
        "sam@example.",
        "a b@c.d",
        "@example.com",
        "sam@example..com",
        "sam@example.com.",
        "sam@.example.com",
    ],
)
def test_US_1_T_9_validate_registration_rejects_malformed_emails(email: str) -> None:
    assert validate_registration(email, "password123") == INVALID_EMAIL


@pytest.mark.parametrize("email", ["sam@example.com", "sam.lee+fridge@mail.example.co.uk", "a@b.co"])
def test_US_1_T_9_validate_registration_accepts_multi_part_domains(email: str) -> None:
    assert validate_registration(email, "password123") is None


def test_US_1_T_9_validate_registration_password_length_boundary() -> None:
    assert validate_registration("sam@example.com", "1234567") == SHORT_PASSWORD
    assert validate_registration("sam@example.com", "12345678") is None
    # Spaces count as characters; the password is never trimmed.
    assert validate_registration("sam@example.com", " " * 8) is None


def test_US_1_T_9_validate_registration_reports_email_error_first() -> None:
    assert validate_registration("sam", "short") == INVALID_EMAIL


def test_US_1_T_9_hash_password_is_not_the_password() -> None:
    hashed = hash_password("password123")

    assert isinstance(hashed, str)
    assert hashed.startswith("$argon2id$")
    assert hashed != "password123"
    assert "password123" not in hashed


def test_US_1_T_9_hash_password_is_salted() -> None:
    assert hash_password("password123") != hash_password("password123")
