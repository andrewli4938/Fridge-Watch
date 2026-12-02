import os
import re
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from google.auth.exceptions import GoogleAuthError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token
from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from backend.database import get_db
from backend.models import User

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


def _secret_key() -> str:
    secret_key = os.getenv("SECRET_KEY")
    if not secret_key:
        raise RuntimeError("SECRET_KEY environment variable is not set.")
    return secret_key


def create_access_token(user_id: int) -> str:
    expires_at = datetime.now(timezone.utc) + ACCESS_TOKEN_LIFETIME
    return jwt.encode({"sub": str(user_id), "exp": expires_at}, _secret_key(), algorithm=TOKEN_ALGORITHM)


# Token check rules, copied from docs/api-contract.md (Auth -> Every /items and /products request).
NOT_AUTHENTICATED_MESSAGE = "Not authenticated"


def read_access_token(token: str) -> int | None:
    """Return the user id in a valid token, or None if the token is not valid."""
    # Read the key first, so a missing key is an error instead of "not valid".
    secret_key = _secret_key()
    try:
        # InvalidTokenError covers a bad signature, an expired token, garbage and missing claims.
        claims = jwt.decode(
            token, secret_key, algorithms=[TOKEN_ALGORITHM], options={"require": ["exp", "sub"]}
        )
    except jwt.InvalidTokenError:
        return None
    try:
        return int(claims["sub"])
    except ValueError:
        return None


# A missing header, a scheme other than Bearer, or "Bearer" with nothing after it all come back as
# None (auto_error=False), so they get the contract's 401 below instead of FastAPI's default.
bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user_id(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> int:
    """The id of the user whose token came with the request, or a 401."""
    user_id = read_access_token(credentials.credentials) if credentials else None
    # A well-signed token for a deleted user must not reach the item routes.
    if user_id is None or db.get(User, user_id) is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=NOT_AUTHENTICATED_MESSAGE,
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user_id


# Google sign-in rules, copied from docs/api-contract.md (Auth -> POST /auth/google). US-1-T-15.
GOOGLE_SIGN_IN_FAILED_MESSAGE = "Could not verify Google sign-in."


def verify_google_credential(credential: str) -> dict | None:
    """Return the claims of a Google ID token we can trust, or None.

    google-auth checks the signature against Google's published keys, that the token has not
    expired, that Google issued it, and that it was issued for our GOOGLE_CLIENT_ID. On top of
    that we require an email Google has verified, since the email is what finds the account.
    """
    client_id = os.getenv("GOOGLE_CLIENT_ID")
    # Not configured, or nothing sent: refuse instead of asking Google.
    if not client_id or not credential:
        return None
    try:
        # A few seconds of leeway, so a server clock slightly behind Google's does not refuse
        # a token issued a moment ago as "used too early".
        claims = id_token.verify_oauth2_token(
            credential, google_requests.Request(), client_id, clock_skew_in_seconds=10
        )
    except ValueError:
        # Bad signature, expired, wrong audience, or not a token at all.
        return None
    except GoogleAuthError:
        # Wrong issuer, or Google's keys could not be fetched. Not a ValueError, so caught apart.
        return None
    if claims.get("email_verified") is not True:
        return None
    email = claims.get("email")
    if not isinstance(email, str) or not email:
        return None
    return claims


def google_owns_email(claims: dict) -> bool:
    """True when Google hosts the email, so a verified token proves who owns the mailbox.

    Google is authoritative only for Gmail addresses and Google Workspace domains (an `hd`
    claim). For any other address, `email_verified` means it was verified once, possibly long
    ago, so it is not enough to sign into an account someone made with a password.
    """
    return claims["email"].lower().endswith("@gmail.com") or bool(claims.get("hd"))
