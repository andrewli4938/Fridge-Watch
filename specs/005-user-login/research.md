# Research: User Login (US-1-T-10)

## R1. How to create the token

- **Decision**: `PyJWT`, `jwt.encode({"sub": str(user.id), "exp": now + 24h}, SECRET_KEY, algorithm="HS256")`.
- **Rationale**: `docs/api-contract.md` (Auth → The token, Libraries) names PyJWT, HS256, `SECRET_KEY`,
  `sub` as the id string and `exp` 24 hours after login. The team approved PyJWT on 2026-11-18.
  The call is one line a student can explain.
- **Alternatives considered**: Hand-rolled HMAC + base64 with the standard library (no dependency,
  but more code to explain and easy to get wrong); `python-jose` (heavier, not named in the contract).

## R2. Token lifetime

- **Decision**: 24 hours, a constant `ACCESS_TOKEN_LIFETIME = timedelta(hours=24)` in `backend/auth.py`.
- **Rationale**: The contract sets it. 60 minutes was considered while drafting the spec and dropped
  because the contract is authoritative (constitution V).

## R3. Where `SECRET_KEY` comes from

- **Decision**: Read `os.getenv("SECRET_KEY")` when a token is created; raise `RuntimeError` if it is
  missing. `backend/database.py` already calls `load_dotenv()` at import time, so `backend/.env`
  values are in the environment. Tests set `SECRET_KEY` in `backend/tests/conftest.py`.
- **Rationale**: Constitution Quality 4 (secrets in environment, never hardcoded). Reading at call
  time keeps the app importable without a key (register and items still work) and lets tests set it.
- **Alternatives considered**: Read once at import (fails tests and unrelated endpoints when unset).

## R4. Unknown email vs. wrong password

- **Decision**: Both return `401 {"detail": "Incorrect email or password."}`. For an unknown email the
  endpoint still runs one password verification against a fixed dummy hash before answering.
- **Rationale**: The contract requires the same message. Skipping the hash for unknown emails makes
  that answer measurably faster, which leaks which emails have accounts. Equalizing costs one line.
- **Alternatives considered**: Skip the dummy check (simpler, but leaks through timing).

## R5. Frontend token handling

- **Decision**: New `loginUser(email, password): Promise<string>` in `frontend/src/api.ts` returns the
  `access_token`. `App` keeps it in `useState<string | null>` and passes it to the existing `token`
  option of `fetchItems` and `createItem`. Logout sets it back to `null`.
- **Rationale**: Spec FR-008; `api.ts` already accepts `token`. In-memory only, because saving it is
  US-1-T-12. The frontend never reads the claims (contract).
- **Error mapping**: `401` → show the contract's `detail`; network failure, any other status or a bad
  body → "Could not sign in. Please try again." (already the Login page's fallback text).

## R6. Preview mode

- **Decision**: When the app runs in dev preview mode (no `VITE_API_URL`), sign-in keeps working
  without a server, as today, and no token is held.
- **Rationale**: Preview mode exists so the UI can be shown without a backend; this task should not
  break it.
