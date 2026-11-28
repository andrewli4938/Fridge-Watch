---

description: "Task list for US-1-T-15: sign in with Google"
---

# Tasks: Sign in with Google (US-1-T-15)

**Input**: Design documents from `specs/013-google-sign-in/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/auth-google.md](contracts/auth-google.md), [quickstart.md](quickstart.md)

**Tests**: Required. This is graded task US-1-T-15 (constitution III, AGENTS rule 4). Backend test names start `test_US_1_T_15_` and frontend ones `US-1-T-15`. Each test must fail before its implementation exists. Once `/task-file US-1-T-15` numbers the acceptance criteria, add `ACn` to each name.

**Organization**: Grouped by the spec's user stories. These steps are for `/speckit-implement` only and are never turned into issues (AGENTS rule 5).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 = create an account with Google, US2 = sign back in with Google, US3 = hidden until turned on
- Paths are relative to the repo root. Run backend commands from the repo root and frontend ones from `frontend/`.
- Backend tests never call Google. They monkeypatch `backend.auth.id_token.verify_oauth2_token`. Frontend tests stub `window.google.accounts.id`.

---

## Phase 1: Setup

- [X] T001 Confirm the branch is `task/US-1-T-15`, branched from up-to-date `main`, and that its first commit is `docs/tasks/sprint-4/US-1-T-15.md` alone, tagged `US-1-T-15-base`. Then run `pytest backend/tests -q` and `npx vitest run` (in `frontend/`) and note the failures already there before any change.
- [X] T002 Add `google-auth` and `requests` to `backend/requirements.txt`, each on its own line after `PyJWT`, with the comment `# Google sign-in (US-1-T-15): verify ID tokens; needs team approval`. Install with `uv pip install -r backend/requirements.txt`. This is a new dependency that needs team approval in PR review (research R1).
- [X] T003 [P] Document the config.
  - Add `GOOGLE_CLIENT_ID=` with a comment to `backend/.env.example`. Create the file if it doesn't exist, without copying any real secret from `backend/.env`.
  - Add `VITE_GOOGLE_CLIENT_ID=` with the comment `# Empty hides the Google button (US-1-T-15 flag)` to `frontend/.env.example`.

---

## Phase 2: Foundational (blocks all stories)

**Purpose**: Accounts can exist without a password, and the contract describes the endpoint.

- [X] T004 [P] In `backend/tests/test_database_migrations.py`, add `test_US_1_T_15_password_hash_migration_is_recorded_once_and_keeps_rows`.
  - On a `sqlite://` engine with an old `users` table (`password_hash` `NOT NULL`) and one row, run `run_migrations(engine)` twice.
  - Assert that `schema_migrations` contains `0004_password_hash_nullable` exactly once and the row is unchanged. SQLite has no `ALTER`, per research R4.
- [X] T005 [P] In `backend/tests/test_database_migrations.py`, add `test_US_1_T_15_new_databases_allow_a_null_password_hash`. Run `Base.metadata.create_all` on a fresh `sqlite://` engine and assert that inspecting `users.password_hash` gives `nullable` True.
- [X] T006 In `backend/models.py`, change `password_hash = Column(String, nullable=False)` to `password_hash = Column(String, nullable=True)`, with a comment that `NULL` means a Google-only account.
- [X] T007 In `backend/migrations/runner.py`:
  - Add `PASSWORD_OPTIONAL_MIGRATION_VERSION = "0004_password_hash_nullable"` and `_apply_password_optional_migration(connection, applied_versions)`. If the version is already applied, return. If `users` exists and `connection.dialect.name == "postgresql"`, execute `ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL`. Always insert the version.
  - Add a comment explaining that SQLite is skipped by design (research R4).
  - Call it last in `run_migrations`.
- [X] T008 In `docs/api-contract.md`, replace the `### POST /auth/google` section with the text in `specs/013-google-sign-in/contracts/auth-google.md` ("POST /auth/google" table and request body). Also update the endpoint-table row's request cell to `` `credential` (Google ID token) ``. Leave everything else in the contract unchanged.
- [X] T009 Run `pytest backend/tests -q`. T004 and T005 should pass, with no new failures.

**Checkpoint**: The schema allows Google-only accounts, and the contract is complete.

---

## Phase 3: User Story 1 - Create an account with Google (Priority: P1) 🎯 MVP

**Goal**: Continuing with Google on either account screen creates the account and opens the inventory.

**Independent Test**: With the flag on and the stub Google returning a new email, the app opens the inventory, and the server has a user with that email and name and a `NULL` `password_hash`.

### Backend tests (write first, see them fail)

- [X] T010 [P] [US1] Create `backend/tests/test_auth_google.py`. Copy the in-memory `client` fixture from `test_auth_login.py`, and add a fixture that sets `GOOGLE_CLIENT_ID=test-client-id` with `monkeypatch.setenv` and a helper `fake_google(monkeypatch, claims_or_error)` that patches `backend.auth.id_token.verify_oauth2_token`. Write these tests:
  - (a) `test_US_1_T_15_new_google_user_is_created_and_signed_in`. Claims `{"email": "Sam@Gmail.com", "email_verified": True, "name": "Sam"}` return `200`, `token_type == "bearer"`, and an `access_token` whose `read_access_token` gives the new user's id. The DB row has email `sam@gmail.com`, name `Sam` and `password_hash is None`.
  - (b) `test_US_1_T_15_google_user_without_a_profile_name_gets_no_name`. With no `name` claim, the row's name is `None`.
  - (c) `test_US_1_T_15_checks_the_token_against_the_client_id`. Assert the patched function was called with the posted credential and `"test-client-id"`.
  - (d) `test_US_1_T_15_refuses_bad_google_sign_ins`. Parametrize over: no body `{}`, `{"credential": ""}`, the stub raising `ValueError`, `email_verified` False, and a missing `email`. Each returns `401` with `{"detail": "Could not verify Google sign-in."}`, and the `users` table gains no row.
  - (e) `test_US_1_T_15_refuses_when_google_is_not_configured`. With `GOOGLE_CLIENT_ID` unset, a valid stub still gets `401` and the same detail.

### Backend implementation

- [X] T011 [US1] In `backend/auth.py`:
  - Add `from google.auth.transport import requests as google_requests` and `from google.oauth2 import id_token`.
  - Add `GOOGLE_SIGN_IN_FAILED_MESSAGE = "Could not verify Google sign-in."`.
  - Add `verify_google_credential(credential: str) -> dict | None`. Read `os.getenv("GOOGLE_CLIENT_ID")`, and return `None` if it is unset or `credential` is empty. Call `id_token.verify_oauth2_token(credential, google_requests.Request(), client_id)`, and return `None` on `ValueError`. Return `None` unless `claims.get("email_verified") is True` and `claims.get("email")` is a non-empty string. Otherwise return the claims.
  - Give the function a docstring listing what `google-auth` checks (research R1).
- [X] T012 [US1] In `backend/main.py`:
  - Add `class GoogleSignInRequest(BaseModel): credential: str = ""`, with a comment that the default keeps the contract's 401 instead of a 422.
  - Add `@app.post("/auth/google", response_model=LoginResponse)`. Call `verify_google_credential`, and raise `HTTPException(401, GOOGLE_SIGN_IN_FAILED_MESSAGE)` on `None`.
  - Set `email = normalize_email(claims["email"])` and `user = _find_user_by_email(db, email)`. If there is none, add `User(email=email, name=_normalize_name(claims.get("name")), password_hash=None)` and commit. On `IntegrityError`, roll back and re-read the user by email (research R3).
  - Return `LoginResponse(access_token=create_access_token(user.id), token_type="bearer")`, matching the login route's return.
- [X] T013 [US1] Run `pytest backend/tests/test_auth_google.py -v`. T010 (a)–(e) should pass.

### Frontend tests (write first, see them fail)

- [X] T014 [P] [US1] In `frontend/src/api.test.ts`, add `describe('googleSignIn (US-1-T-15)')` with these tests:
  - (a) `googleSignIn('cred')` POSTs to `http://api.test/auth/google` with headers `{'Content-Type': 'application/json'}` and body `JSON.stringify({ credential: 'cred' })`, and returns `access_token`.
  - (b) A network error, a `401`, a `500`, and a `200` without a string `access_token` each throw `'Could not sign in with Google. Please try again.'`.
- [X] T015 [P] [US1] Create `frontend/src/components/GoogleSignInButton.test.tsx`. It stubs `window.google = { accounts: { id: { initialize: vi.fn(), renderButton: vi.fn() } } }` before rendering and deletes it after. Write these tests:
  - (a) `initialize` is called with `client_id: 'cid'` and a callback, and `renderButton` is called with the element `getByTestId('google-sign-in')` and `expect.objectContaining({ text: 'continue_with' })`.
  - (b) Calling the captured callback with `{ credential: 'abc' }` calls `onCredential('abc')` once.
  - (c) With `window.google` absent, the component adds exactly one `script[src="https://accounts.google.com/gsi/client"]`. Firing `error` on that script removes the container.
- [X] T016 [US1] In `frontend/src/App.test.tsx`, add `describe('Google sign-in (US-1-T-15)')`. It stubs `VITE_API_URL` and `VITE_GOOGLE_CLIENT_ID='cid'`, does `vi.resetModules()` and imports `App`, stubs `window.google` as in T015, and uses `fetchMock`. Write these tests:
  - (a) `US-1-T-15 continuing with Google on sign-in opens the inventory with the saved token`. Open Sign in and invoke the captured callback with `{ credential: 'cred' }`. The fetch to `/auth/google` answers `{ access_token: 'g-token', token_type: 'bearer' }` and `/items` answers `[]`. Assert the heading "My refrigerator" shows, the `/items` call has `Authorization: Bearer g-token`, and `localStorage['fridgewatch.accessToken'] === 'g-token'`.
  - (b) The same from Create account, with no "Account created" step in between.
  - (c) A `401` from `/auth/google` shows the `alert` "Could not sign in with Google. Please try again." and stays on the screen.

### Frontend implementation

- [X] T017 [P] [US1] In `frontend/src/api.ts`, add `googleSignIn(credential: string): Promise<string>`, with `const GOOGLE_FALLBACK_MESSAGE = 'Could not sign in with Google. Please try again.'`. Follow `loginUser`'s structure: base URL check, `fetch` in `try`, `response.json().catch(() => null)`, `status !== 200` or a non-string `access_token` throws the fallback, and return `access_token`.
- [X] T018 [P] [US1] Create `frontend/src/components/GoogleSignInButton.tsx`, exporting `GoogleSignInButton({ clientId, onCredential })`.
  - Hold the latest `onCredential` in a ref, so the callback never goes stale.
  - In `useEffect`, when `window.google?.accounts?.id` is missing, append the GSI `<script async>` only if none exists, and listen for `load` and `error`. On ready, call `initialize({ client_id: clientId, callback: (response) => onCredentialRef.current(response.credential) })` and `renderButton(containerRef.current, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', width: containerRef.current.offsetWidth || 320 })`.
  - On script `error`, set a `failed` state and render `null`.
  - Otherwise render `<div ref={containerRef} data-testid="google-sign-in" className="flex justify-center" />`.
  - Declare the minimal `window.google` type in the same file, using no `any`.
- [X] T019 [US1] In `frontend/src/pages/Login.tsx` and `frontend/src/pages/Register.tsx`:
  - Add the optional props `googleClientId?: string` and `onGoogleCredential?: (credential: string) => Promise<void>`.
  - When both are set, render after the `</form>`: a divider `<div className="my-5 flex items-center gap-3 text-xs text-muted-foreground" role="separator"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>`, then `<GoogleSignInButton clientId={googleClientId} onCredential={handleGoogle} />`.
  - `handleGoogle` clears `submitError`, awaits `onGoogleCredential(credential)`, and on rejection calls `setSubmitError(message)`. The existing `alert` shows it.
  - Change nothing when either prop is missing.
- [X] T020 [US1] In `frontend/src/App.tsx`:
  - Read `const googleClientId = isPreview ? '' : (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '')`.
  - Extract the post-login steps from Login's `onSubmit` into `const finishSignIn = (newToken: string) => { saveToken(newToken); setToken(newToken); setNotice(null); setPrefillEmail(''); setIsLoading(true); setIsLoggedIn(true) }`. Use it in Login's `onSubmit`, with no behaviour change, and in a new `const handleGoogleCredential = async (credential: string) => finishSignIn(await googleSignIn(credential))`.
  - Pass `googleClientId={googleClientId || undefined}` and `onGoogleCredential={handleGoogleCredential}` to both `Login` and `Register`.
- [X] T021 [US1] Run `npx vitest run src/api.test.ts src/components/GoogleSignInButton.test.tsx src/App.test.tsx src/pages` in `frontend/`. T014–T016 should pass, with no new failures.

**Checkpoint**: A new user can sign up with Google end to end, against the stubs.

---

## Phase 4: User Story 2 - Sign back in with Google (Priority: P2)

**Goal**: The same Google account always reaches the same account, including an existing email-and-password account, and Google-only accounts can't use password sign-in.

**Independent Test**: Two Google sign-ins return tokens for the same user id. A registered email plus Google reaches that id with its name kept. Password sign-in for a Google-only account returns `401` "Incorrect email or password."

### Tests (write first, see them fail)

- [X] T022 [P] [US2] In `backend/tests/test_auth_google.py`, add these tests:
  - (a) `test_US_1_T_15_second_google_sign_in_reaches_the_same_account`. Two posts give tokens for the same user id, and the `users` count is 1.
  - (b) `test_US_1_T_15_google_reaches_an_existing_password_account_and_keeps_its_name`. Register `sam@gmail.com`, password `password123`, name `Samuel`. Google claims for `SAM@gmail.com` with name `Sam` reach the same id. The name stays `Samuel`, `password_hash` is unchanged, and password login still works.
  - (c) `test_US_1_T_15_google_fills_in_a_missing_name`. Register without a name. Google with name `Sam` sets the name to `Sam`.
- [X] T023 [P] [US2] In `backend/tests/test_auth_login.py`, add `test_US_1_T_15_google_only_account_cannot_use_password_login`. Insert `User(email="g@gmail.com", password_hash=None)` through `TestingSessionLocal`. `login(client, "g@gmail.com", "anything123")` returns `401` with `{"detail": "Incorrect email or password."}`, not a 500.

### Implementation

- [X] T024 [US2] In `backend/main.py` `POST /auth/google`, when `user` exists and `user.name is None`, set `user.name = _normalize_name(claims.get("name"))` and commit. Never change an existing `password_hash` (data-model rules).
- [X] T025 [US2] In `backend/main.py` `login`, after the unknown-email branch, add: `if user.password_hash is None:` run `verify_password(payload.password, DUMMY_PASSWORD_HASH)` and raise `HTTPException(401, INCORRECT_LOGIN_MESSAGE)`. Add a comment that a Google-only account answers like an unknown email (research R5).
- [X] T026 [US2] Run `pytest backend/tests -v -k "US_1_T_15 or US_1_T_10 or US_1_T_9"`. T022 and T023 should pass, along with the existing login and register tests.

**Checkpoint**: Repeat and mixed sign-ins land in one account.

---

## Phase 5: User Story 3 - Hidden until turned on (Priority: P3)

**Goal**: With `VITE_GOOGLE_CLIENT_ID` empty, or in preview mode, no Google button appears and no Google script loads.

**Independent Test**: With the flag off, both account screens render no `google-sign-in` element and no GSI script tag.

### Tests (write first; they may already pass because of T019 and T020, so check that each fails when the flag check is removed)

- [ ] T027 [P] [US3] In `frontend/src/App.test.tsx` `describe('Google sign-in (US-1-T-15)')`, add these tests:
  - (a) `US-1-T-15 with no Google client ID neither account screen shows Google`. Stub `VITE_GOOGLE_CLIENT_ID=''`, open Sign in and then Create account, and assert there is no `getByTestId('google-sign-in')`, no `separator`, and no `script[src*="accounts.google.com"]` in `document`.
  - (b) `US-1-T-15 with a client ID both account screens show the or divider and the Google button`.
- [ ] T028 [P] [US3] In `frontend/src/pages/Login.test.tsx` and `frontend/src/pages/Register.test.tsx`, add `US-1-T-15 renders no Google section without Google props`, which checks the existing renders have no `separator` and no `google-sign-in`.
- [ ] T029 [US3] Run `npx vitest run src/App.test.tsx src/pages` in `frontend/`. T027 and T028 should pass. Temporarily make `googleClientId` always `'cid'` in `App.tsx` and confirm T027 (a) fails, then revert.

**Checkpoint**: The release is safe with the feature switched off.

---

## Phase 6: Polish & Cross-Cutting

- [ ] T030 Run `pytest backend/tests -q`, then `npm run lint && npm run typecheck && npx vitest run && npm run build` in `frontend/`. Fix only what this task caused, and list the failures that were already there from T001.
- [ ] T031 Before committing T008, the user announces the `POST /auth/google` contract change, the nullable `password_hash` and the two new Python packages in the group chat (constitution V and the dependency rule). Record this in the PR description.
- [ ] T032 Run the manual steps in `specs/013-google-sign-in/quickstart.md` once Rin or Jen has set up the Google OAuth client and the env vars. Until then, note in the PR that this was verified only against the stubs. Take a Supabase `pg_dump` before the deploy runs migration 0004.

---

## Dependencies & Execution Order

- **T001** comes before everything, and **T002** before any backend test that imports `google`.
- **Phase 2 (T004–T009)** blocks US1. Google-created users need the nullable `password_hash`.
- **US1 backend (T010–T013)** comes before **US2 (T022–T026)**, which extends the same route and test file.
- **US1 frontend (T014–T021)** can run alongside the US1 backend once T002 is done, because the files are different.
- **US3 (T027–T029)** comes after T019 and T020.
- **Polish (T030–T032)** comes last.

### Parallel Opportunities

- T003 alongside T002. T004 and T005 together.
- In US1: T010 (backend) alongside T014 and T015 (frontend). T017 and T018 together.
- In US2: T022 alongside T023.
- In US3: T027 alongside T028.

## Parallel Example: User Story 1

```bash
Task: "T010 backend Google tests in backend/tests/test_auth_google.py"
Task: "T014 googleSignIn tests in frontend/src/api.test.ts"
Task: "T015 GoogleSignInButton tests in frontend/src/components/GoogleSignInButton.test.tsx"
# then
Task: "T017 googleSignIn in frontend/src/api.ts"
Task: "T018 GoogleSignInButton in frontend/src/components/GoogleSignInButton.tsx"
```

## Implementation Strategy

1. **MVP = Phase 2 + US1.** It delivers story #112 scenario 4. Commit after T013 (backend) and again after T021 (frontend).
2. **US2** makes repeat and mixed sign-ins safe. It's needed before release, because without T025 a Google-only account trying a password gets a 500.
3. **US3** proves the flag, so the feature can be merged switched off.
4. Commit per phase on `task/US-1-T-15`. Never amend, rebase or force-push. If PR #115 merges first, bring `main` in with `git merge origin/main` and resolve the `Login.tsx`, `Register.tsx` and `App.tsx` overlap.
5. If the team cuts Google sign-in at the freeze, leave the PR unapproved, as agreed.

## Notes

- Pass story ranges to `/speckit-implement`, e.g. `T001-T013 only`.
