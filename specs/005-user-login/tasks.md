---

description: "Task list for User Login (US-1-T-10)"
---

# Tasks: User Login (US-1-T-10)

**Input**: Design documents from `specs/005-user-login/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/login.md, quickstart.md

**Tests**: Required. The constitution and `docs/tasks/sprint-2/US-1-T-10.md` need at least one test per acceptance criterion, named with the task ID, written first and failing before the code exists. Backend: `def test_US_1_T_10_ACn_…`. Frontend: `it('US-1-T-10 ACn …')`.

**Acceptance criteria used below** (the task file lists them with the same numbers):

| AC | Criterion |
|---|---|
| AC1 | Right email and password → `200` with `access_token` and `token_type: "bearer"` |
| AC2 | Email is trimmed and lowercased before lookup (`  Sam@Example.COM ` signs in) |
| AC3 | The token is HS256-signed with `SECRET_KEY`, `sub` = user id as a string, `exp` = 24 hours after login |
| AC4 | Wrong password → `401 {"detail": "Incorrect email or password."}` |
| AC5 | Unknown email → the same `401` and body as AC4 |
| AC6 | Signing in on the login page with the right details shows the inventory |
| AC7 | A refused sign-in shows "Incorrect email or password." on the login page, keeps the email, and does not show the inventory |
| AC8 | A network failure or unexpected response shows "Could not sign in. Please try again." |
| AC9 | After sign-in, loading and adding food send `Authorization: Bearer <token>` |
| AC10 | Logging out discards the token; signing in again uses the new token |

**Organization**: Grouped by the spec's user stories. US1 = sign in (AC1–AC3, AC6, AC9, AC10), US2 = refused sign-in (AC4, AC5, AC7, AC8). All of it is graded task US-1-T-10.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1, US2 from spec.md
- Paths are from the repo root: `backend/`, `frontend/src/`

## Conventions for every task

- Python: snake_case, type hints on every signature, `HTTPException` for API errors (`docs/code-style.md`).
- TypeScript: named exports, `@/` imports, no new npm packages (use `fireEvent` from `@testing-library/react`).
- Backend endpoint tests follow `backend/tests/test_auth_register.py`: in-memory SQLite engine with `StaticPool`, a `client` fixture that drops/creates tables and overrides `get_db`, and `TestClient(app)`. Create accounts through `POST /auth/register`, not by inserting rows.
- Frontend tests stub `fetch` with `globalThis.fetch = vi.fn()…` and set the API URL with `vi.stubEnv('VITE_API_URL', 'http://api.test')`, then `vi.resetModules()` and import `@/App` (see `frontend/src/App.test.tsx`).
- Reuse from `backend/auth.py`: `normalize_email()`, `password_hasher`. Do not change registration behavior. Keep `get_current_user_id()` unchanged (US-1-T-11).
- Do not touch `frontend/src/pages/Login.tsx` (it already shows a rejected `Error`'s message, keeps the email and disables the button while submitting), `DeleteButton`, or `frontend/src/components/ui/`.
- Exact strings (do not paraphrase):
  - `"Incorrect email or password."`
  - `"Could not sign in. Please try again."`
  - `"bearer"`
  - Button text: `Sign in`, `Log out` (existing)

---

## Phase 1: Setup

**Purpose**: The one new dependency and the test secret.

- [X] T001 Add `PyJWT` on its own line to `backend/requirements.txt` (approved by the team 2026-11-18) and install it into the repo `.venv` (`uv pip install -r backend/requirements.txt`).
- [X] T002 In `backend/tests/conftest.py`, add `os.environ["SECRET_KEY"] = "test-secret-key-for-pytest-only-32b"` next to the existing `DATABASE_URL` line, so every test run has a signing key.

---

## Phase 2: Foundational (pure helpers in `backend/auth.py`)

**Purpose**: Token creation and password checking as plain functions, testable without a database.

- [X] T003 [P] Write failing unit tests in a new `backend/tests/test_auth_token.py` (pure functions only, no `TestClient`):
  - `test_US_1_T_10_AC3_create_access_token_claims`: `create_access_token(7)` decodes with `jwt.decode(token, os.environ["SECRET_KEY"], algorithms=["HS256"])` to `sub == "7"`, and `exp` is 24 hours after now (within 60 seconds).
  - `test_US_1_T_10_AC3_create_access_token_rejects_wrong_key`: decoding with a different key raises `jwt.InvalidSignatureError`.
  - `test_US_1_T_10_AC3_create_access_token_needs_secret_key` (edge case): with `monkeypatch.delenv("SECRET_KEY")`, `create_access_token(7)` raises `RuntimeError`.
  - `test_US_1_T_10_AC4_verify_password_matches_only_the_right_password`: with `stored = hash_password("password123")`, `verify_password("password123", stored)` is `True`; `"password124"` and `"Password123"` are `False`; `" password123"` (leading space, not trimmed) is `False`.
- [X] T004 Implement in `backend/auth.py` (makes T003 pass), below `hash_password`:
  - `import os`, `from datetime import datetime, timedelta, timezone`, `import jwt`.
  - Constants `INCORRECT_LOGIN_MESSAGE = "Incorrect email or password."`, `ACCESS_TOKEN_LIFETIME = timedelta(hours=24)`, `TOKEN_ALGORITHM = "HS256"`.
  - `verify_password(password: str, password_hash: str) -> bool`: `return password_hasher.verify(password, password_hash)`.
  - `create_access_token(user_id: int) -> str`: read `os.getenv("SECRET_KEY")`; if empty, `raise RuntimeError("SECRET_KEY environment variable is not set.")`; return `jwt.encode({"sub": str(user_id), "exp": datetime.now(timezone.utc) + ACCESS_TOKEN_LIFETIME}, secret_key, algorithm=TOKEN_ALGORITHM)`.
  - A module-level `DUMMY_PASSWORD_HASH = hash_password("not-a-real-password")` with a one-line comment: used so an unknown email takes as long as a wrong password.

**Checkpoint**: `pytest backend/tests/test_auth_token.py -v` passes.

---

## Phase 3: User Story 1 - Sign in with my account (Priority: P1) 🎯 MVP

**Goal**: `POST /auth/login` returns a token for the right details; the app signs in through it, keeps the token in memory and sends it on item requests.

**Independent Test**: Register `sam@example.com` / `password123`, sign in with `  Sam@Example.COM ` / `password123`, see the inventory, and the `GET /items` request carries `Authorization: Bearer <token>`.

### Tests for User Story 1 (write first, confirm they fail)

- [X] T005 [P] [US1] Create `backend/tests/test_auth_login.py` with the shared test setup from "Conventions" and helpers `register(client, email, password)` and `login(client, email, password)`, then:
  - `test_US_1_T_10_AC1_login_returns_token`: register then log in with the same details → `200`, body keys exactly `{"access_token", "token_type"}`, `token_type == "bearer"`, `access_token` is a non-empty `str`.
  - `test_US_1_T_10_AC2_login_normalizes_email`: register `sam@example.com`, log in with `"  Sam@Example.COM "` → `200`.
  - `test_US_1_T_10_AC3_login_token_names_the_user`: decode the returned token with `jwt.decode(..., os.environ["SECRET_KEY"], algorithms=["HS256"])`; `sub == str(<id from the register response>)`.
- [X] T006 [P] [US1] Add a `describe('loginUser (US-1-T-10)')` block to `frontend/src/api.test.ts`:
  - `it('US-1-T-10 AC1 loginUser posts the email and password and returns the token')`: fetch resolves `{ ok: true, status: 200, json: async () => ({ access_token: 'abc', token_type: 'bearer' }) }`; `loginUser('sam@example.com', 'password123')` resolves `'abc'`; fetch called with `'http://api.test/auth/login'`, `method: 'POST'`, `headers: { 'Content-Type': 'application/json' }`, body `JSON.stringify({ email, password })`.
- [X] T007 [P] [US1] Add a `describe('App sign-in (US-1-T-10)')` block to `frontend/src/App.test.tsx`, with fetch mocked by URL (`/auth/login` → 200 token; `/items` → 200 `[]`; `POST /items` → 201 item):
  - `it('US-1-T-10 AC6 signing in with the right details shows the inventory')`: type email and password, click `Sign in`, expect the `Log out` button to appear.
  - `it('US-1-T-10 AC9 item requests send the token')`: after sign-in, the `GET /items` call has `headers: { Authorization: 'Bearer abc' }`; adding a food item sends the same header on `POST /items`.
  - `it('US-1-T-10 AC10 logging out drops the token')`: sign in (token `abc`), click `Log out`, sign in again with the login mock now returning `def`; the next `/items` call uses `Bearer def`, and the login page is shown in between.

### Implementation for User Story 1

- [X] T008 [US1] In `backend/main.py`: add `LoginRequest(BaseModel)` with `email: str`, `password: str` and `LoginResponse(BaseModel)` with `access_token: str`, `token_type: str`; import `INCORRECT_LOGIN_MESSAGE`, `DUMMY_PASSWORD_HASH`, `create_access_token`, `verify_password` from `backend.auth`; add `@app.post("/auth/login", response_model=LoginResponse)` `def login(payload: LoginRequest, db: Session = Depends(get_db)) -> LoginResponse` after `register`: `email = normalize_email(payload.email)`, `user = _find_user_by_email(db, email)`, then the success path returns `LoginResponse(access_token=create_access_token(user.id), token_type="bearer")`. Leave the failure path to T013.
- [X] T009 [P] [US1] In `frontend/src/api.ts`, add `export async function loginUser(email: string, password: string): Promise<string>` after `registerUser`, shaped like it: `LOGIN_FALLBACK_MESSAGE = 'Could not sign in. Please try again.'`; no base URL → throw fallback; POST `{ email, password }` as JSON to `${baseUrl}/auth/login`; on `200` with a body whose `access_token` is a string, return it. Leave 401 and other failures to T014.
- [X] T010 [US1] In `frontend/src/App.tsx`: add `const [token, setToken] = useState<string | null>(null)`. In the `Login` `onSubmit`, take `(email, password)`; when not `isPreview`, `setToken(await loginUser(email, password))` before the existing `setNotice(null)`, `setPrefillEmail('')`, `setIsLoggedIn(true)` (a rejected `loginUser` stops there and `Login` shows the message). Pass `token ?? undefined` to `fetchItems({ signal, token })` and to `createItem(newItem, { token })`; add `token` to the effect's dependency list. The `LogoutButton` `onLogout` also calls `setToken(null)`. Preview mode signs in without calling `loginUser`.
- [X] T011 [US1] Update the existing `US-1-T-9 AC7 … after sign-in and logout` test in `frontend/src/App.test.tsx` so its fetch mock also answers `/auth/login` with `200 { access_token: 'abc', token_type: 'bearer' }` (its assertions stay the same; it now fails only because sign-in calls the server).

**Checkpoint**: `pytest backend/tests -k US_1_T_10 -v` passes for AC1–AC3; `cd frontend && npm run test` passes for AC1, AC6, AC9, AC10 and all existing tests.

---

## Phase 4: User Story 2 - Wrong details are refused the same way (Priority: P1)

**Goal**: Wrong password and unknown email both get `401 "Incorrect email or password."`; the login page shows it and keeps the email; other failures show the fallback.

**Independent Test**: With `sam@example.com` registered, sign in with `password124`, then with `nobody@example.com`; both show "Incorrect email or password.", the email stays filled in, the inventory does not appear.

### Tests for User Story 2 (write first, confirm they fail)

- [X] T012 [P] [US2] Add to `backend/tests/test_auth_login.py`:
  - `test_US_1_T_10_AC4_wrong_password_is_401`: register `sam@example.com` / `password123`, log in with `password124` → `401`, body `{"detail": "Incorrect email or password."}`, no `access_token` key.
  - `test_US_1_T_10_AC5_unknown_email_is_401_same_body`: log in as `nobody@example.com` → `401` with exactly the same body as the AC4 case.
  - `test_US_1_T_10_AC4_password_is_case_sensitive` (edge case): `Password123` → `401`.
- [X] T013 [US2] In `backend/main.py` `login`: if `user is None`, call `verify_password(payload.password, DUMMY_PASSWORD_HASH)` and raise `HTTPException(status_code=401, detail=INCORRECT_LOGIN_MESSAGE)`; if `not verify_password(payload.password, user.password_hash)`, raise the same exception.
- [X] T014 [P] [US2] Add to the `loginUser` block in `frontend/src/api.test.ts`, then implement in `frontend/src/api.ts`:
  - `it('US-1-T-10 AC7 loginUser throws the server detail on 401')`: 401 with `{ detail: 'Incorrect email or password.' }` → rejects with that message.
  - `it('US-1-T-10 AC8 loginUser throws the fallback on network errors and other statuses')`: fetch rejects → `'Could not sign in. Please try again.'`; 500 → same; 200 with `{}` (no `access_token`) → same; 200 whose `json()` rejects → same.
  - Implementation: wrap `fetch` in `try/catch` (network → fallback); on `401`, read `detail` like `registerUser` does and throw it (fallback if not a string); any status other than `200` → fallback; `response.json().catch(() => null)` then check `access_token` is a string.
- [X] T015 [P] [US2] Add to the `App sign-in (US-1-T-10)` block in `frontend/src/App.test.tsx`:
  - `it('US-1-T-10 AC7 a refused sign-in shows the message and keeps the email')`: login mock answers 401 `{ detail: 'Incorrect email or password.' }`; after clicking `Sign in`, `Incorrect email or password.` is shown, the Email field still has the typed email, and `Log out` is not shown.
  - `it('US-1-T-10 AC8 an unreachable server shows the fallback')`: login fetch rejects → `Could not sign in. Please try again.` is shown.

**Checkpoint**: all `US_1_T_10` / `US-1-T-10` tests pass.

---

## Phase 5: Polish & verification

- [X] T016 Run the full checks from the repo root: `.venv/bin/python -m pytest backend/tests -v` and `cd frontend && npm run lint && npm run typecheck && npm run test && npm run build`. Fix anything that fails without weakening a test.
- [ ] T017 Walk through `specs/005-user-login/quickstart.md` "Manual check" steps 1–7 against the running app and note the result in the PR. _(API steps checked with curl on 2026-11-18; browser steps 1–7 still to do by hand.)_
- [X] T018 Confirm each AC1–AC10 above has at least one test whose name starts with `US-1-T-10` / `US_1_T_10`, and that each such test fails with the implementation removed (constitution III, AGENTS.md rule 4).

---

## Dependencies & Execution Order

- Phase 1 (T001, T002) → Phase 2 (T003 → T004) → US1 → US2 → Polish.
- US2's backend work (T012–T013) needs the `login` endpoint from T008; its frontend work (T014–T015) needs `loginUser` from T009 and the App wiring from T010.
- Within each story, tests are written first and must fail before the matching implementation step.

## Parallel Opportunities

- T003 runs alongside T001/T002 once `PyJWT` is installed.
- US1 tests T005 (backend), T006 (`api.test.ts`) and T007 (`App.test.tsx`) touch different files.
- T008 (backend) and T009 (`api.ts`) are independent.
- US2 tests T012, T014 and T015 touch different files.

## Implementation Strategy

1. MVP = Phases 1–3: real sign-in with a token, sent on item requests. Do not open a PR at this point: until T013, wrong details are not refused properly.
2. Phase 4 completes the contract (`401` with the shared message) and the user-facing errors.
3. Phase 5 runs every check and the manual walk-through before the PR.

## Out of scope (other tasks)

- Checking tokens on `/items` and `/products`, `get_current_user_id()`, `DeleteButton` sending the token, "Please log in again." on 401: US-1-T-11 (#73).
- Saving the token across reloads, logout clearing a saved token, expired saved tokens: US-1-T-12 (#74).
