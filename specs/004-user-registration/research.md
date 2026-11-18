# Research: User Registration (US-1-T-9)

No `NEEDS CLARIFICATION` items were left in the Technical Context. These are the design decisions
made while planning.

## 1. Password hashing

- **Decision**: `pwdlib[argon2]`, using `PasswordHash.recommended()` (Argon2id, random salt per hash).
- **Rationale**: Named in `docs/api-contract.md`. Argon2 is the current OWASP first choice; the
  salt makes two equal passwords hash differently (spec Story 3, scenario 2). One call to hash, one
  to verify (login, US-1-T-10).
- **Alternatives considered**: `passlib[bcrypt]` (unmaintained, warnings on new bcrypt versions);
  `hashlib.pbkdf2_hmac` from the standard library (no new dependency, but you must manage salt,
  iterations and the storage format yourself, which is more lines to explain and easier to get
  wrong).
- **Open item**: The contract says team approval is requested in the PR. Confirm it before adding
  the line to `backend/requirements.txt` (AGENTS.md rule 7).

## 2. Email format check

- **Decision**: A plain function using the regex `^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$` on the trimmed,
  lowercased email.
- **Rationale**: Matches the contract's "`name@domain.tld` form" and nothing more. Short enough to
  explain in one sentence. Rejects `sam`, `sam@`, `sam@example`, `sam@example.`, `a b@c.d`, and
  domains with leading, trailing or doubled dots (`sam@.example.com`, `sam@example..com`,
  `sam@example.com.`), a gap found in code review.
- **Alternatives considered**: Pydantic `EmailStr` (needs the `email-validator` package, and its
  failures return `422`, not the contract's `400` with our exact message); a full RFC 5322 regex
  (unreadable, not needed).

## 3. Returning `400` instead of FastAPI's `422`

- **Decision**: The request model declares `email: str` and `password: str` with no constraints.
  The endpoint calls `validate_registration(email, password)`, which returns the error message or
  `None`; the endpoint raises `HTTPException(400, detail=message)`.
- **Rationale**: The contract requires `400` with exact `detail` strings. Field constraints would
  make FastAPI answer `422` with a list-shaped `detail`. A missing or non-string field still gives
  `422`, which the contract does not cover and the frontend shows as the fallback message.
- **Check order**: email form first, then password length, then duplicate (database). One message
  at a time.

## 4. Duplicate emails, including at the same moment

- **Decision**: Look up the normalized email first and return `409` if found; also catch
  SQLAlchemy `IntegrityError` on commit (roll back, return `409`).
- **Rationale**: Because the email is lowercased before it is stored, the existing `UNIQUE`
  constraint on `users.email` is also case-insensitive in practice, so the database itself stops a
  second account if two requests race. No schema change needed.
- **Alternatives considered**: A case-insensitive unique index on `lower(email)` (schema change,
  not needed while all writes normalize); checking only in Python (race can create two accounts).

## 5. Navigation between Login and Register

- **Decision**: `App.tsx` holds `view: 'login' | 'register'`, plus `notice` and `prefillEmail` for
  the success return. `Login` gets an `onCreateAccount` callback and optional `notice` and
  `initialEmail` props; `Register` gets `onSubmit`, `onBackToLogin`.
- **Rationale**: The app has no router today and already switches screens with state. Adding
  `react-router` would be a new dependency (needs team approval) for two screens.
- **Alternatives considered**: `react-router-dom` (new dependency); `window.location.hash`
  (works, but more to explain and test than state).

## 6. Frontend error messages

- **Decision**: `registerUser` in `api.ts` reads `detail` from the body for `400` and `409` and
  throws it as the `Error` message; any other failure (network, `422`, `5xx`, missing
  `VITE_API_URL`) throws "Could not create your account. Please try again." The page shows the
  error in a `role="alert"` paragraph, like `Login.tsx` does.
- **Rationale**: The backend messages are already written for users (contract), so showing them
  as-is keeps one source of truth.
- **Client-side checks**: None. The form uses `noValidate`, so the browser's own popups (for
  `type="email"`, `required`, `minLength`) never replace the spec's exact messages. `type="email"`
  stays for the mobile keyboard. Empty fields go to the server and get the email or password
  message. One source of truth, less code to explain.
- **Alternatives considered**: `minLength={8}` / native validation (shows browser wording, not
  "Password must be at least 8 characters.", so spec Story 2 tests would fail); duplicating the
  rules in TypeScript (two copies of each rule to keep in sync).

## 7. Existing seed user

- **Note**: `backend/main.py` seeds `test@test.com` with `password_hash="fakehash"` on startup.
  Registration does not touch it. Registering `test@test.com` returns `409`, which is correct.
  Replacing the seed is out of scope (US-1-T-10/11).
