import os
import re
from datetime import datetime, timedelta, timezone

import jwt
from pwdlib import PasswordHash

# Registration rules and messages, copied from docs/api-contract.md (Auth -> POST /auth/register).
# name@domain.tld: the domain is dot-separated parts, none of them empty, so no
# leading, trailing or doubled dots.
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$")
MIN_PASSWORD_LENGTH = 8
INVALID_EMAIL_MESSAGE = "Enter a valid email address."
SHORT_PASSWORD_MESSAGE = "Password must be at least 8 characters."
DUPLICATE_EMAIL_MESSAGE = "An account with this email already exists."

# Argon2id with a random salt for every hash.
password_hasher = PasswordHash.recommended()


def normalize_email(email: str) -> str:
    return email.strip().lower()


def validate_registration(email: str, password: str) -> str | None:
    """Return the first error message for this input, or None if it is valid.

    `email` must already be normalized. The password is checked as typed, never trimmed.
    """
    if not EMAIL_PATTERN.fullmatch(email):
        return INVALID_EMAIL_MESSAGE
    if len(password) < MIN_PASSWORD_LENGTH:
        return SHORT_PASSWORD_MESSAGE
    return None


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


# Login rules, copied from docs/api-contract.md (Auth -> POST /auth/login and The token).
INCORRECT_LOGIN_MESSAGE = "Incorrect email or password."
ACCESS_TOKEN_LIFETIME = timedelta(hours=24)
TOKEN_ALGORITHM = "HS256"

# Checked against when the email has no account, so an unknown email takes as long as a wrong password.
DUMMY_PASSWORD_HASH = hash_password("not-a-real-password")


def verify_password(password: str, password_hash: str) -> bool:
    return password_hasher.verify(password, password_hash)


def create_access_token(user_id: int) -> str:
    secret_key = os.getenv("SECRET_KEY")
    if not secret_key:
        raise RuntimeError("SECRET_KEY environment variable is not set.")
    expires_at = datetime.now(timezone.utc) + ACCESS_TOKEN_LIFETIME
    return jwt.encode({"sub": str(user_id), "exp": expires_at}, secret_key, algorithm=TOKEN_ALGORITHM)


# Andrew: replace the body of get_current_user_id() with real JWT logic when login is ready.


def get_current_user_id() -> int:
    return 1
