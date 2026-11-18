---

description: "Task list for User Registration (US-1-T-9)"
---

# Tasks: User Registration (US-1-T-9)

**Input**: Design documents from `specs/004-user-registration/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/register.md, quickstart.md

**Tests**: Required. The constitution and `docs/tasks/sprint-2/US-1-T-9.md` need at least one test per acceptance criterion (AC1–AC10), named with the task ID, written first and failing before the code exists. Backend: `def test_US_1_T_9_ACn_…`. Frontend: `it('US-1-T-9 ACn …')`.

**Organization**: Grouped by the spec's user stories. US1 = create an account, US2 = clear errors, US3 = only a hash is stored. All of it is graded task US-1-T-9.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1, US2, US3 from spec.md
- Paths are from the repo root: `backend/`, `frontend/src/`

## Conventions for every task

- Python: snake_case, type hints on every signature, `HTTPException` for API errors (`docs/code-style.md`).
- TypeScript: named exports, PascalCase components, `@/` imports, no new npm packages (use `fireEvent` from `@testing-library/react`; `@testing-library/user-event` is not installed).
- Backend endpoint tests follow `backend/tests/test_patch_item.py`: in-memory SQLite engine with `StaticPool`, `app.dependency_overrides[get_db]`, `Base.metadata.create_all(bind=test_engine)`, `TestClient(app)`, and a clean `users` table before each test.
- Frontend tests stub `fetch` with `globalThis.fetch = vi.fn()…` like `frontend/src/services/productApi.test.ts`, and set the API URL with `vi.stubEnv('VITE_API_URL', 'http://api.test')`.
- Exact strings (do not paraphrase):
  - `"Enter a valid email address."`
  - `"Password must be at least 8 characters."`
  - `"An account with this email already exists."`
  - `"Could not create your account. Please try again."`
  - `"Account created. Sign in to continue."`
  - Link and button text: `Create an account`, `Back to sign in`, `Create account`

---

## Phase 1: Setup

**Purpose**: The one new dependency.

- [X] T001 Add `pwdlib[argon2]` on its own line to `backend/requirements.txt` and install it (`pip install -r backend/requirements.txt`). **Only after the team approves it** (contract says approval is requested in the PR; AGENTS.md rule 7). Stop and ask if not approved.

---

## Phase 2: Foundational (pure functions, used by every story)

**Purpose**: Validation and hashing as plain functions in `backend/auth.py`, testable without a database. Keep the existing `get_current_user_id()` unchanged.

- [X] T002 [P] Write failing unit tests in `backend/tests/test_auth_validation.py` (pure functions only, no `TestClient`):
  - `test_US_1_T_9_normalize_email_trims_and_lowercases`: `"  Sam@Example.COM "` → `"sam@example.com"`.
  - `test_US_1_T_9_validate_registration_accepts_valid_input`: `("sam@example.com", "password123")` → `None`.
  - `test_US_1_T_9_validate_registration_rejects_malformed_emails`: each of `""`, `"sam"`, `"sam@"`, `"sam@example"`, `"sam@example."`, `"a b@c.d"`, `"@example.com"` → `"Enter a valid email address."`.
  - `test_US_1_T_9_validate_registration_password_length_boundary`: 7 chars → `"Password must be at least 8 characters."`; exactly 8 → `None`; `"        "` (8 spaces) → `None` (not trimmed).
  - `test_US_1_T_9_validate_registration_reports_email_error_first`: `("sam", "short")` → `"Enter a valid email address."`.
  - `test_US_1_T_9_hash_password_is_not_the_password`: `hash_password("password123")` is a `str`, starts with `"$argon2id$"`, is not equal to and does not contain `"password123"`.
  - `test_US_1_T_9_hash_password_is_salted`: two hashes of `"password123"` differ.
- [X] T003 Implement in `backend/auth.py` (makes T002 pass):
  - Constants `EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$")`, `MIN_PASSWORD_LENGTH = 8`, `INVALID_EMAIL_MESSAGE`, `SHORT_PASSWORD_MESSAGE`, `DUPLICATE_EMAIL_MESSAGE` holding the exact strings above.
  - `normalize_email(email: str) -> str`: `email.strip().lower()`.
  - `validate_registration(email: str, password: str) -> str | None`: takes an already-normalized email; returns the email message if `EMAIL_PATTERN.fullmatch(email)` fails, else the password message if `len(password) < MIN_PASSWORD_LENGTH`, else `None`. Never trims the password.
  - `hash_password(password: str) -> str`: one module-level `PasswordHash.recommended()` from `pwdlib`; return `.hash(password)`.

**Checkpoint**: `pytest backend/tests/test_auth_validation.py -v` passes.

---

## Phase 3: User Story 1 - Create an account (Priority: P1) 🎯 MVP

**Goal**: `POST /auth/register` creates an account; the login page links to a register page; success returns to login with a notice and the email filled in.

**Independent Test**: From the login page, follow "Create an account", register `sam@example.com` / `password123`, land back on login with "Account created. Sign in to continue." and the email filled in; one `users` row exists.

### Tests for User Story 1 (write first, confirm they fail)

- [X] T004 [P] [US1] Create `backend/tests/test_auth_register.py` with the shared test setup from "Conventions", then `test_US_1_T_9_AC1_register_returns_201_and_normalized_email`: POST `/auth/register` with `{"email": "  Sam@Example.COM ", "password": "password123"}` → status `201`, body `{"id": <int>, "email": "sam@example.com"}`, exactly one `User` row with that email.
- [X] T005 [P] [US1] Create `frontend/src/pages/Login.test.tsx`:
  - `it('US-1-T-9 AC6 login page links to the register page')`: render `<Login onSubmit={…} onCreateAccount={spy} />`, click the `Create an account` link/button, expect `spy` called once.
  - `it('US-1-T-9 AC7 login page shows the notice and prefilled email')`: render with `notice="Account created. Sign in to continue."` and `initialEmail="sam@example.com"`; expect the notice text, the Email field value `sam@example.com`, the Password field value `""`.
- [X] T006 [P] [US1] Create `frontend/src/pages/Register.test.tsx` with `it('US-1-T-9 AC6 back link returns to sign in')`: render `<Register onSubmit={…} onBackToLogin={spy} />`, click `Back to sign in`, expect `spy` called once; also expect an Email field, a Password field and a `Create account` button.
- [X] T007 [P] [US1] Create `frontend/src/App.test.tsx` with `it('US-1-T-9 AC7 successful registration returns to login with notice and email')`: `vi.stubEnv('VITE_API_URL', 'http://api.test')`, `vi.resetModules()`, then `const { App } = await import('@/App')` (the module reads the env at import time). Stub `fetch` to resolve `{ ok: true, status: 201, json: async () => ({ id: 1, email: 'sam@example.com' }) }`. Render, click `Create an account`, type `Sam@Example.com` / `password123`, click `Create account`; expect `fetch` called with `http://api.test/auth/register`, `method: 'POST'`, JSON body `{ email: 'Sam@Example.com', password: 'password123' }`; then (`findByText`) the login page shows `Account created. Sign in to continue.`, Email value `sam@example.com`, Password value `""`. `vi.unstubAllEnvs()` after.

### Implementation for User Story 1

- [X] T008 [US1] In `backend/main.py`: add `RegisterRequest(BaseModel)` with `email: str`, `password: str` (no Field constraints, so bad input gets our `400`, not `422`), and `RegisterResponse(BaseModel)` with `id: int`, `email: str`. Add `@app.post("/auth/register", response_model=RegisterResponse, status_code=201)` `def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> RegisterResponse`: `email = normalize_email(payload.email)`; `message = validate_registration(email, payload.password)`; if message → `raise HTTPException(status_code=400, detail=message)`; create `User(email=email, password_hash=hash_password(payload.password))`, add, commit, refresh; return `RegisterResponse(id=user.id, email=user.email)`. No auth dependency on this route. Makes T004 pass. (Duplicate handling is T015.)
- [X] T009 [P] [US1] In `frontend/src/api.ts`: export `interface RegisteredUser { id: number; email: string }` and `async function registerUser(email: string, password: string): Promise<RegisteredUser>`: base URL read like `createItem`; if missing throw `Error("Could not create your account. Please try again.")`; `POST ${baseUrl}/auth/register` with `Content-Type: application/json` and `JSON.stringify({ email, password })`; on `201` return the parsed body after checking `typeof id === 'number' && typeof email === 'string'`. (Error mapping is T017.)
- [X] T010 [P] [US1] Create `frontend/src/pages/Register.tsx`, named export `Register`, props `{ onSubmit: (email: string, password: string) => Promise<void>; onBackToLogin: () => void }`. Same card layout and classes as `Login.tsx`, heading "Create your account". `<form noValidate>` with Email (`id="register-email"`, `type="email"`, `autoComplete="email"`) and Password (`id="register-password"`, `type="password"`, `autoComplete="new-password"`) inputs with `<label htmlFor>`; a `Button` `type="submit"` labelled `Create account`; a `type="button"` link-style control `Back to sign in` that calls `onBackToLogin`. On submit: `preventDefault`, call `onSubmit(email, password)` (do not trim; the server normalizes). Makes T006 pass.
- [X] T011 [US1] Edit `frontend/src/pages/Login.tsx`: add props `onCreateAccount: () => void`, `notice?: string | null` (default `null`), `initialEmail?: string` (default `''`); start the email state from `initialEmail`; render `notice` above the form in a `<p role="status">` when set; add a `type="button"` link-style `Create an account` control below the form that calls `onCreateAccount`. Keep the existing sign-in behaviour and props unchanged. Makes T005 pass.
- [X] T012 [US1] Edit `frontend/src/App.tsx`: add state `view: 'login' | 'register'` (default `'login'`), `notice: string | null`, `prefillEmail: string`. When logged out: if `view === 'register'` render `<Register onSubmit={async (email, password) => { const user = await registerUser(email, password); setPrefillEmail(user.email); setNotice('Account created. Sign in to continue.'); setView('login') }} onBackToLogin={() => setView('login')} />`; otherwise render `Login` with the existing `onSubmit`, plus `onCreateAccount={() => { setNotice(null); setView('register') }}`, `notice`, `initialEmail={prefillEmail}`, and `key={prefillEmail}` so the email field resets to the new value. Registration never sets `isLoggedIn`. Makes T007 pass.

**Checkpoint**: T004–T007 pass; a new account can be created end to end.

---

## Phase 4: User Story 2 - Clear errors for bad input (Priority: P1)

**Goal**: Duplicate, malformed and short inputs get their exact message; any other failure gets the fallback; double submit sends one request.

**Independent Test**: Each bad input on the register page shows its message, keeps the typed email, and creates no account.

### Tests for User Story 2 (write first, confirm they fail)

- [X] T013 [P] [US2] Add to `backend/tests/test_auth_register.py`:
  - `test_US_1_T_9_AC2_duplicate_email_any_case_returns_409`: register `sam@example.com`, then `" SAM@Example.com "` → `409`, `{"detail": "An account with this email already exists."}`, still one row.
  - `test_US_1_T_9_AC2_concurrent_duplicate_returns_409`: insert `User(email="sam@example.com", password_hash="x")` directly, monkeypatch the endpoint's duplicate lookup so it finds nothing (simulates the race), register `sam@example.com` → `409` with the same detail, still one row (unique constraint path).
  - `test_US_1_T_9_AC3_malformed_email_returns_400`: for `"sam"`, `"sam@"`, `"sam@example"`, `""` → `400`, `{"detail": "Enter a valid email address."}`, zero rows.
  - `test_US_1_T_9_AC4_password_length_boundary`: 7 chars → `400`, `{"detail": "Password must be at least 8 characters."}`, zero rows; 8 chars → `201`.
- [X] T014 [P] [US2] Add to `frontend/src/pages/Register.test.tsx`:
  - `it('US-1-T-9 AC8 shows the server message and keeps the email')`: `onSubmit` rejects with `new Error('An account with this email already exists.')`; after submit expect `role="alert"` with that text and Email value still the typed email.
  - `it('US-1-T-9 AC9 shows the fallback when the server cannot be reached')`: `onSubmit` rejects with `new Error('Could not create your account. Please try again.')`; expect that alert.
  - `it('US-1-T-9 AC10 disables the button while submitting')`: `onSubmit` returns a pending promise; click `Create account` twice; expect `onSubmit` called once and the button disabled.
- [X] T015 [P] [US2] Add `frontend/src/api.test.ts`:
  - `it('US-1-T-9 AC8 registerUser throws the server detail on 400 and 409')`: `fetch` resolves `{ ok: false, status: 409, json: async () => ({ detail: 'An account with this email already exists.' }) }` → rejects with that message; same for a `400` detail.
  - `it('US-1-T-9 AC9 registerUser throws the fallback on network errors and other statuses')`: `fetch` rejects (`TypeError('Failed to fetch')`) → rejects with `Could not create your account. Please try again.`; same for status `500` and `422`.

### Implementation for User Story 2

- [X] T016 [US2] In `backend/main.py` `register`: after validation, `if db.query(User).filter(User.email == email).first(): raise HTTPException(status_code=409, detail=DUPLICATE_EMAIL_MESSAGE)`. Wrap `db.commit()` in `try/except IntegrityError` (from `sqlalchemy.exc`): `db.rollback()` then raise the same `409`. Keep the lookup in one small helper (e.g. `_find_user_by_email(db, email) -> User | None`) so T013's race test can monkeypatch it. Makes T013 pass.
- [X] T017 [US2] In `frontend/src/api.ts` `registerUser`: wrap the `fetch` in `try/catch` → fallback message on network error; if `response.status` is `400` or `409`, read the JSON body and throw `Error(detail)` when `detail` is a string, else the fallback; any other non-`201` → fallback. Makes T015 pass.
- [X] T018 [US2] In `frontend/src/pages/Register.tsx`: add `isSubmitting` and `submitError` state like `Login.tsx`; clear the error and set `isSubmitting` before calling `onSubmit`; on rejection show `cause.message` (or the fallback for non-`Error`) in `<p role="alert">`; `finally` reset `isSubmitting`; return early if already submitting; `disabled={isSubmitting}` on the button with label `Creating account…` while busy. Never clear the email on error. Makes T014 pass.

**Checkpoint**: T013–T015 pass; all error paths behave per the spec.

---

## Phase 5: User Story 3 - Passwords never stored in readable form (Priority: P1)

**Goal**: Prove at the endpoint level that only a salted hash is stored and nothing sensitive is returned. The hashing itself is done in T003/T008.

**Independent Test**: Register two users with the same password and inspect the `users` rows and the response bodies.

- [X] T019 [US3] Add `test_US_1_T_9_AC5_only_hash_is_stored_and_returned` to `backend/tests/test_auth_register.py`: register `a@example.com` and `b@example.com`, both with `"password123"`. For each row: `password_hash != "password123"`, `"password123" not in password_hash`, starts with `"$argon2id$"`. The two hashes differ. Each `201` body's keys are exactly `{"id", "email"}`. Should pass with no code change; confirm it fails first by temporarily storing the plain password locally (do not commit that).

**Checkpoint**: All ten acceptance criteria have a passing test.

---

## Phase 6: Polish & Verification

- [X] T020 Run `pytest backend/tests -v`; every existing test still passes alongside the new ones.
- [X] T021 Run `cd frontend && npm run lint && npm run typecheck && npm test && npm run build`; all clean.
- [X] T022 Walk through the manual and curl checks in `specs/004-user-registration/quickstart.md` against a running backend and frontend, including the `$argon2id$` SQL check.
- [X] T023 [P] Confirm every acceptance criterion in `docs/tasks/sprint-2/US-1-T-9.md` (AC1–AC10) is covered by a test name containing it, and open the PR from `task/US-1-T-9` with `Closes #71`, noting the `pwdlib[argon2]` approval.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (T001)**: Team approval first. Blocks T002/T003 (hashing needs `pwdlib`).
- **Foundational (T002–T003)**: Blocks every story's backend work.
- **US1 (T004–T012)**: After Foundational. The MVP.
- **US2 (T013–T018)**: Backend part after T008 (extends `register`); frontend part after T009–T010 (extends `registerUser` and `Register`).
- **US3 (T019)**: After T008.
- **Polish (T020–T023)**: After all stories.

### Within Each Story

- Tests first, run them, see them fail, then implement.
- Backend: `auth.py` functions → endpoint. Frontend: `api.ts` and `Register.tsx` → `Login.tsx` → `App.tsx`.

### Parallel Opportunities

- T002 can be written while waiting for T001's approval (it will fail on import until T001/T003).
- US1 tests T004, T005, T006, T007 touch different files.
- T009 and T010 are different files; T011 then T012 depend on them.
- US2 tests T013, T014, T015 touch different files; T016 (backend) and T017/T018 (frontend) can run side by side.

---

## Parallel Example: User Story 1

```bash
# Tests, all different files:
Task: "T004 backend/tests/test_auth_register.py AC1"
Task: "T005 frontend/src/pages/Login.test.tsx AC6, AC7"
Task: "T006 frontend/src/pages/Register.test.tsx AC6"
Task: "T007 frontend/src/App.test.tsx AC7"

# Then the independent pieces:
Task: "T009 registerUser in frontend/src/api.ts"
Task: "T010 Register page in frontend/src/pages/Register.tsx"
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. T001 (after approval) → T002–T003.
2. T004–T012: an account can be created from the login page.
3. Stop and check: T004–T007 pass, quickstart rows 1–2 work.

### Incremental Delivery

1. Add US2 (T013–T018): every error path.
2. Add US3 (T019): proof that only a hash is stored.
3. Polish (T020–T023), then the PR.

All three stories are one graded task, so they ship together in one PR. Build them in this order so each step can be explained and checked on its own.

---

## Acceptance criterion → test map

| AC (task file) | Test(s) | Task |
|---|---|---|
| 1 Success `201`, normalized email, one row | `test_US_1_T_9_AC1_…` | T004 |
| 2 Duplicate any case `409` | `test_US_1_T_9_AC2_…` (×2) | T013 |
| 3 Malformed email `400` | `test_US_1_T_9_AC3_…` | T013 |
| 4 Password 7 fails, 8 passes | `test_US_1_T_9_AC4_…` | T013 |
| 5 Only hash stored and returned | `test_US_1_T_9_AC5_…` | T019 |
| 6 Links between login and register | `US-1-T-9 AC6 …` (Login, Register) | T005, T006 |
| 7 Notice + prefilled email after success | `US-1-T-9 AC7 …` (Login, App) | T005, T007 |
| 8 Server message shown, email kept | `US-1-T-9 AC8 …` (Register, api) | T014, T015 |
| 9 Fallback when server unreachable | `US-1-T-9 AC9 …` (Register, api) | T014, T015 |
| 10 Button disabled while submitting | `US-1-T-9 AC10 …` | T014 |

---

## Notes

- Commit after each task or small group; never amend, rebase or force-push `task/US-1-T-9`.
- Every line must be explainable by the author (constitution I); keep functions small.
- Do not edit `frontend/src/components/ui/` or add packages beyond `pwdlib[argon2]`.
