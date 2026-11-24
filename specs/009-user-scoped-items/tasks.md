---

description: "Task list for Only Show Each User Their Own Fridge (US-1-T-11)"
---

# Tasks: Only Show Each User Their Own Fridge (US-1-T-11)

**Input**: Design documents from `specs/009-user-scoped-items/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/auth-guard.md, quickstart.md

**Tests**: Required. The constitution and `docs/tasks/sprint-2/US-1-T-11.md` need at least one test per acceptance criterion, named with the task ID, written first and failing before the code exists. Backend: `def test_US_1_T_11_ACn_…`. Frontend: `it('US-1-T-11 ACn …')`.

**Acceptance criteria used below** (the task file lists them with the same numbers):

| AC | Criterion |
|---|---|
| AC1 | With a valid token, `GET /items` returns only that user's items; two users each see only their own |
| AC2 | `POST /items` and `POST /items/batch` save items under the token's user |
| AC3 | `PATCH /items/{id}` and `DELETE /items/{id}` on another user's item → `404 {"detail": "Item not found"}`, item unchanged |
| AC4 | Each guarded endpoint without an `Authorization` header → `401`, `WWW-Authenticate: Bearer`, `{"detail": "Not authenticated"}` |
| AC5 | A malformed, wrong-key, expired or unknown-user token → the same `401`; a refused `POST` adds no rows |
| AC6 | `POST /auth/register` and `POST /auth/login` still work without a token |
| AC7 | After sign-in, deleting an item and looking up a scanned barcode send `Authorization: Bearer <token>` |
| AC8 | A `401` on loading the inventory shows the login page with "Please log in again." |
| AC9 | A `401` on adding food, marking opened, deleting, barcode lookup or saving reviewed rows shows the login page with "Please log in again." |
| AC10 | After a `401` returns the app to login, signing in again shows the inventory and requests use the new token |

**Organization**: Grouped by the spec's user stories. US1 = own fridge (AC1–AC3, AC7), US2 = refused requests (AC4–AC6), US3 = back to login (AC8–AC10). All of it is graded task US-1-T-11.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1, US2, US3 from spec.md
- Paths are from the repo root: `backend/`, `frontend/src/`

## Conventions for every task

- Python: snake_case, type hints on every signature, `HTTPException` for API errors (`docs/code-style.md`).
- TypeScript: named exports, `@/` imports, no new npm packages (use `fireEvent` from `@testing-library/react`).
- New backend endpoint tests follow `backend/tests/test_auth_login.py`: in-memory SQLite with `StaticPool`, a `client` fixture that drops/creates tables and overrides only `get_db`, and `TestClient(app)`. Create accounts through `POST /auth/register` and get tokens through `POST /auth/login`, never by inserting rows. **Never override `get_current_user_id` in a `US-1-T-11` test.**
- Frontend tests stub `fetch` with `globalThis.fetch = vi.fn()…`, set `vi.stubEnv('VITE_API_URL', 'http://api.test')`, then `vi.resetModules()` and import `@/App` (see the `App sign-in (US-1-T-10)` block in `frontend/src/App.test.tsx` and its `mockServer`, `signIn`, `itemsCalls` helpers).
- Do not touch `frontend/src/pages/Login.tsx` (it already shows `notice` in a `role="status"` paragraph), `frontend/src/components/ui/`, `docs/api-contract.md`, or the database schema.
- Exact strings (do not paraphrase):
  - `"Not authenticated"` (backend `detail`)
  - `"Bearer"` (`WWW-Authenticate` header value)
  - `"Item not found"` (existing)
  - `"Please log in again."` (login notice)
  - `"Could not delete item. Try again."` (existing `DeleteButton` message)

---

## Phase 1: Setup

**Purpose**: Keep existing tests for other features passing once the guard is real.

- [X] T001 [P] In `backend/tests/test_items_batch.py`, add an `autouse` pytest fixture that sets `app.dependency_overrides[get_current_user_id] = lambda: 1` (import `get_current_user_id` from `backend.auth`) before each test and `app.dependency_overrides.pop(get_current_user_id, None)` after. Comment: these tests check batching, not auth; the guard is tested in `test_auth_guard.py`. No assertion changes.
- [X] T002 [P] In `backend/tests/test_product_lookup.py`, add the same `autouse` fixture as T001. No assertion changes.
- [X] T003 [P] In `backend/tests/test_patch_item.py` `setUpClass`, add `app.dependency_overrides[get_current_user_id] = lambda: 1` next to the existing `get_db` override (its `tearDownClass` already clears overrides). Check the user id the tests insert their items under and use that id. No assertion changes.

---

## Phase 2: Foundational (pure helper in `backend/auth.py`)

**Purpose**: Token checking as a plain function, testable without HTTP or a database.

- [X] T004 [P] Write failing unit tests in `backend/tests/test_auth_token.py` (pure functions only, no `TestClient`):
  - `test_US_1_T_11_AC5_read_access_token_returns_user_id`: `read_access_token(create_access_token(7)) == 7`.
  - `test_US_1_T_11_AC5_read_access_token_rejects_wrong_key`: a token made with `jwt.encode({"sub": "7", "exp": <now + 1h>}, "other-key", algorithm="HS256")` → `None`.
  - `test_US_1_T_11_AC5_read_access_token_rejects_expired` (edge case): `exp` one second in the past, signed with `os.environ["SECRET_KEY"]` → `None`.
  - `test_US_1_T_11_AC5_read_access_token_rejects_malformed` (edge case): `"nonsense"`, `""` → `None`.
  - `test_US_1_T_11_AC5_read_access_token_rejects_bad_claims` (edge case): correctly signed tokens with no `sub`, with `sub="abc"`, and with no `exp` → `None`.
  - `test_US_1_T_11_AC5_read_access_token_needs_secret_key` (edge case): with `monkeypatch.delenv("SECRET_KEY")` → raises `RuntimeError`.
- [X] T005 Implement in `backend/auth.py` (makes T004 pass):
  - Move the key check from `create_access_token` into `_secret_key() -> str` (raises `RuntimeError("SECRET_KEY environment variable is not set.")` when empty) and call it from `create_access_token`; the token it creates does not change.
  - `NOT_AUTHENTICATED_MESSAGE = "Not authenticated"`.
  - `read_access_token(token: str) -> int | None`: `claims = jwt.decode(token, _secret_key(), algorithms=[TOKEN_ALGORITHM], options={"require": ["exp", "sub"]})` inside `try` / `except jwt.InvalidTokenError: return None`; then `try: return int(claims["sub"])` / `except ValueError: return None`. Get the key before the `try`, so a missing key raises instead of returning `None`.

**Checkpoint**: `pytest backend/tests/test_auth_token.py -v` passes, including the existing `US_1_T_10` tests.

---

## Phase 3: User Story 1 - My fridge is mine alone (Priority: P1) 🎯 MVP

**Goal**: Each request acts for the token's user: listing, adding and batch-saving use that user, another user's item is "not found", and the app sends the token on delete and barcode lookup.

**Independent Test**: Register Sam and Alex, add an item with each token; `GET /items` with each token lists only its own item; Alex's `PATCH`/`DELETE` on Sam's item → `404` and Sam's item is unchanged.

### Tests for User Story 1 (write first, confirm they fail)

- [X] T006 [US1] Create `backend/tests/test_auth_guard.py` with the setup from "Conventions" and helpers `token_for(client, email) -> str` (registers with `password123`, logs in, returns `access_token`) and `auth(token) -> dict[str, str]` (`{"Authorization": f"Bearer {token}"}`), then:
  - `test_US_1_T_11_AC1_each_user_lists_only_their_items`: Sam posts "Milk", Alex posts "Eggs"; `GET /items` with Sam's token → names `["Milk"]`; with Alex's → `["Eggs"]`.
  - `test_US_1_T_11_AC2_created_items_belong_to_the_token_user`: Sam posts one item with `POST /items` and two with `POST /items/batch` (`[{"name": "Yogurt", "quantity": 2}]`); Sam's `GET /items` has all 3, Alex's has none.
  - `test_US_1_T_11_AC3_cannot_patch_or_delete_another_users_item`: Sam posts "Milk"; with Alex's token, `PATCH /items/{id}` `{"opened_date": "2026-11-20"}` → `404 {"detail": "Item not found"}` and `DELETE /items/{id}` → `404`; Sam's `GET /items` still has Milk with `opened_date` `None`.
  Before T007, these fail because the stub puts every request on user 1.
- [X] T007 [P] [US1] In `frontend/src/App.test.tsx`, add a `describe('App token checks (US-1-T-11)')` block reusing the US-1-T-10 helpers (copy `mockServer` if it is not reachable, and extend it to answer `DELETE /items/{id}` with `204` and `GET /products/{barcode}` with `200 { barcode, name: 'Greek Yogurt', food_type: null }`):
  - `it('US-1-T-11 AC7 deleting an item sends the token')`: sign in (token `abc`) with one item listed, click `Delete`; the `DELETE` call has `headers` containing `Authorization: 'Bearer abc'`.
  - `it('US-1-T-11 AC7 looking up a scanned barcode sends the token')`: sign in, click `Scan food`, enter a barcode through the manual-entry field (see `frontend/src/components/ManualBarcodeEntry.tsx` for its label and button); the `/products/` call has `Authorization: 'Bearer abc'`.
  _Done as: `App.test.tsx` mocks `ScannerPage`, so the App test checks the stub receives `token: 'abc'`, and `frontend/src/pages/ScannerPage.test.tsx` checks `getProduct` is called with `{ token: 'abc' }` (and, for AC9, that a refused lookup calls `onUnauthorized`)._

### Implementation for User Story 1

- [X] T008 [US1] In `backend/auth.py`, replace the stub and its "Andrew: replace…" comment with the real dependency:
  - `from fastapi import Depends, HTTPException, status`, `from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer`, `from sqlalchemy.orm import Session`, `from backend.database import get_db`, `from backend.models import User`.
  - `bearer_scheme = HTTPBearer(auto_error=False)` with a comment: missing header, a non-Bearer scheme or an empty token all come back as `None`, so they get the contract's 401 below.
  - `get_current_user_id(credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme), db: Session = Depends(get_db)) -> int`: `user_id = read_access_token(credentials.credentials) if credentials else None`; if `user_id is None or db.get(User, user_id) is None`, raise `HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=NOT_AUTHENTICATED_MESSAGE, headers={"WWW-Authenticate": "Bearer"})`; else return `user_id`.
  - Check `python -c "import backend.main"` works (no circular import).
  The item routes in `backend/main.py` already use `Depends(get_current_user_id)` and filter by `user_id`; do not change them. T006 passes.
- [X] T009 [P] [US1] In `frontend/src/api.ts`, add `export async function deleteItem(itemId: number, { token }: CreateItemOptions = {}): Promise<void>`: no base URL → throw `Error('Could not delete item. Try again.')`; `fetch(`${baseUrl}/items/${itemId}`, { method: 'DELETE', headers: token ? { Authorization: `Bearer ${token}` } : undefined })` inside `try` (network → same error); non-`ok` → same error. (401 handling is T018.)
- [X] T010 [US1] In `frontend/src/components/DeleteButton.tsx`, add a `token?: string` prop and replace the inline `fetch` and base-URL check with `await deleteItem(itemId, { token })`; on success `onDeleted(itemId)`; on any error show `'Could not delete item. Try again.'`. Keep the double-click guard (`isDeletingRef`) and the `Delete` aria-label.
- [X] T011 [US1] In `frontend/src/pages/ScannerPage.tsx`, add `token?: string` to `ScannerPageProps` and call `getProduct(trimmed, { token })`.
- [X] T012 [US1] In `frontend/src/App.tsx`, pass `token={token ?? undefined}` to `DeleteButton` and to `ScannerPage`. T007 passes.

**Checkpoint**: `pytest backend/tests -k "US_1_T_11_AC1 or US_1_T_11_AC2 or US_1_T_11_AC3" -v` and the AC7 frontend tests pass; all existing tests still pass.

---

## Phase 4: User Story 2 - Requests without valid sign-in are refused (Priority: P1)

**Goal**: Every `/items` and `/products` endpoint returns the contract's 401 for a missing or invalid token and changes nothing; `/auth/*` still needs no token.

**Independent Test**: Each guarded endpoint with no header, `Bearer nonsense`, a wrong-key token, an expired token and a token for user 999 → `401`, `WWW-Authenticate: Bearer`, `{"detail": "Not authenticated"}`; a refused `POST /items` leaves the table empty.

### Tests for User Story 2 (write first, confirm they fail)

- [X] T013 [US2] Add to `backend/tests/test_auth_guard.py`:
  - A list `GUARDED = [("GET", "/items", None), ("POST", "/items", {"name": "Milk"}), ("POST", "/items/batch", [{"name": "Milk"}]), ("PATCH", "/items/1", {"opened_date": "2026-11-20"}), ("DELETE", "/items/1", None), ("GET", "/products/123", None)]` and a helper `assert_not_authenticated(response)` checking `status_code == 401`, `response.headers["www-authenticate"] == "Bearer"`, `response.json() == {"detail": "Not authenticated"}`.
  - `test_US_1_T_11_AC4_requests_without_a_token_are_refused`: `pytest.mark.parametrize` over `GUARDED` with no `Authorization` header → `assert_not_authenticated`. Patch `backend.main.fetch_open_food_facts_product` so the products case never reaches the network.
  - `test_US_1_T_11_AC5_bad_tokens_are_refused`: parametrize over headers `{"Authorization": "Bearer nonsense"}`, `{"Authorization": "Basic abc"}`, `{"Authorization": "Bearer "}`, a wrong-key token, an expired token (`exp` in the past, right key) and a valid token for `sub="999"` (no such user) → `GET /items` gives `assert_not_authenticated`.
  - `test_US_1_T_11_AC5_refused_post_adds_no_rows`: `POST /items` and `POST /items/batch` with `Bearer nonsense` → 401; then with a real token, `GET /items` → `[]`.
  - `test_US_1_T_11_AC6_auth_endpoints_need_no_token`: `POST /auth/register` → `201` and `POST /auth/login` → `200` with no `Authorization` header.

### Implementation for User Story 2

- [X] T014 [US2] In `backend/main.py`, add `dependencies=[Depends(get_current_user_id)]` to the `@app.get("/products/{barcode}", ...)` decorator (the route does not use the id). The item routes are already guarded by T008. T013 passes.

**Checkpoint**: `pytest backend/tests -v` passes, including every `US_1_T_11` backend test and the overridden older tests from Phase 1.

---

## Phase 5: User Story 3 - The app sends me back to login (Priority: P2)

**Goal**: A 401 from any inventory or product call drops the token and shows the login page with "Please log in again."; signing in again works with the new token.

**Independent Test**: Sign in, make `GET /items` answer 401; the login page shows "Please log in again."; sign in again (new token) and the inventory loads with the new token.

### Tests for User Story 3 (write first, confirm they fail)

- [X] T015 [P] [US3] In `frontend/src/api.test.ts`, add a `describe('401 handling (US-1-T-11)')` block: for each of `fetchItems()`, `createItem(item)`, `createItemsBatch([item])`, `markItemOpened(1)`, `deleteItem(1)` with fetch resolving status 401, the promise rejects with an instance of `UnauthorizedError` (`await expect(p).rejects.toBeInstanceOf(UnauthorizedError)`). Name: `it('US-1-T-11 AC9 inventory calls throw UnauthorizedError on 401')`. Also `it('US-1-T-11 AC8 fetchItems throws UnauthorizedError on 401')` for `fetchItems` alone.
- [X] T016 [P] [US3] In `frontend/src/services/productApi.test.ts`, add `it('US-1-T-11 AC9 getProduct throws UnauthorizedError on 401')`; the existing 404 and network tests stay as they are.
- [X] T017 [US3] In the `App token checks (US-1-T-11)` block of `frontend/src/App.test.tsx`, give `mockServer` a way to answer one chosen request with `401 { detail: 'Not authenticated' }`, then:
  - `it('US-1-T-11 AC8 a 401 loading the inventory returns to login')`: `GET /items` → 401 after sign-in; `Please log in again.` is shown, `Sign in` is shown, `Log out` is not.
  - `it.each(['add food', 'mark opened', 'delete', 'barcode lookup', 'save reviewed rows'])('US-1-T-11 AC9 a 401 on %s returns to login')`: inventory loads with one fridge item, then the chosen action's request answers 401; `Please log in again.` and `Sign in` are shown. Drive each action through the UI the existing tests use (add-food dialog; `openButton()`; `Delete`; `Scan food` → manual entry; `Scan food` → manual entry → review → save).
  - `it('US-1-T-11 AC10 signing in after a 401 uses the new token')`: tokens `['abc', 'def']`; `GET /items` with `abc` → 401; sign in again; the inventory shows, and the last `/items` call has `Authorization: 'Bearer def'`.
- [X] T018 [US3] Remove the `'unauthorized'` case from the `it.each(['http', 'network', 'unauthorized'])` "US-8-T-3 AC5 preserves data and supports retry" test in `frontend/src/App.test.tsx` (keep `http` and `network` unchanged), with a one-line comment that a 401 now returns to login (US-1-T-11 AC9, spec FR-010). Note it in the PR description.

### Implementation for User Story 3

- [X] T019 [US3] In `frontend/src/api.ts`, add `export class UnauthorizedError extends Error {}` with a comment: thrown on any 401 from an inventory or product call so the app can return to login. In `fetchItems`, `createItem`, `createItemsBatch`, `markItemOpened` and `deleteItem`, throw `new UnauthorizedError(<that function's existing 401 message, or its generic message for deleteItem>)` when `response.status === 401`. Keep every existing message, so the existing `api.test.ts` tests (e.g. US-7-T-2 AC6) still pass. T015 passes.
- [X] T020 [US3] In `frontend/src/services/productApi.ts`, `import { UnauthorizedError } from '@/api'` and, before the generic `!response.ok` branch, `if (response.status === 401) throw new UnauthorizedError('Please log in again.')`. T016 passes.
- [X] T021 [US3] In `frontend/src/App.tsx`, add one function `signOut(notice: string | null)` that calls `setToken(null)`, `setIsLoggedIn(false)`, `setItems([])`, `setError(null)`, `setIsLoading(true)`, `setScreen('inventory')`, `setView('login')`, `setNotice(notice)`. `LogoutButton`'s `onLogout` calls `signOut(null)`. Add `const handleUnauthorized = () => signOut('Please log in again.')`.
- [X] T022 [US3] In `frontend/src/App.tsx`, catch `UnauthorizedError` in App's own calls: in the `fetchItems` effect's `.catch`, call `handleUnauthorized()` instead of `setError` when `cause instanceof UnauthorizedError`; in `onAddFood` and the review `onSave`, wrap the API call in `try`/`catch` that calls `handleUnauthorized()` and returns for `UnauthorizedError`, and rethrows anything else (so the dialog and `ReviewPage` keep showing other errors).
- [X] T023 [P] [US3] In `frontend/src/components/MarkAsOpenedButton.tsx`, add `onUnauthorized: () => void` to its props; in `catch`, if `cause instanceof UnauthorizedError` call `onUnauthorized()` and return, else keep the current `setError`.
- [X] T024 [P] [US3] In `frontend/src/components/DeleteButton.tsx`, add `onUnauthorized: () => void`; in `catch`, if the error is an `UnauthorizedError` call `onUnauthorized()`, else show `'Could not delete item. Try again.'`.
- [X] T025 [P] [US3] In `frontend/src/pages/ScannerPage.tsx`, add `onUnauthorized?: () => void`; in the lookup `catch`, if `err instanceof UnauthorizedError` call `onUnauthorized?.()` and return before the row-error update.
- [X] T026 [US3] In `frontend/src/App.tsx`, pass `onUnauthorized={handleUnauthorized}` to `MarkAsOpenedButton`, `DeleteButton` and `ScannerPage`. T017 passes.

**Checkpoint**: `cd frontend && npm run test -- --run` passes, including every `US-1-T-11` test and all existing tests except the removed T018 case.

---

## Phase 6: Polish & verification

- [X] T027 Run the full checks from the repo root: `.venv/bin/python -m pytest backend/tests -v` and `cd frontend && npm run lint && npm run typecheck && npm run test -- --run && npm run build`. Fix anything that fails without weakening a test.
- [X] T028 Walk through `specs/009-user-scoped-items/quickstart.md` "Manual check" steps 1–6 and "API check" against the running app and note the result in the PR. _(API check run 2026-11-24 against a throwaway database: 401 with `WWW-Authenticate: Bearer`, Sam sees only Milk, Alex only Eggs, products without a token 401. Browser steps 1–6 checked by hand on 2026-11-24.)_
- [X] T029 Confirm each AC1–AC10 above has at least one test whose name starts with `US-1-T-11` / `US_1_T_11`, and that each fails with the implementation removed (constitution III, AGENTS.md rule 4).

---

## Dependencies & Execution Order

- Phase 1 (T001–T003) must land with or before T008, or the older tests fail with 401.
- Phase 2 (T004 → T005) → US1 (T006–T012) → US2 (T013–T014) → US3 (T015–T026) → Polish.
- US2 needs the dependency from T008. US3 needs `deleteItem` (T009) and the token props (T010–T012).
- Within each story, tests are written first and must fail before the matching implementation step.

## Parallel Opportunities

- T001, T002, T003 and T004 touch different files.
- In US1, the backend test (T006) and the frontend test (T007) are independent; T009 runs alongside T008.
- In US3, T015 and T016 touch different files; T023, T024 and T025 each touch one component.

## Implementation Strategy

1. MVP = Phases 1–3: real per-user inventories and the token on every request. Don't open a PR here: until T014 the products lookup is unguarded, and until Phase 5 an expired token leaves a stuck error.
2. Phase 4 finishes the backend contract.
3. Phase 5 adds the return-to-login behavior.
4. Phase 6 runs every check and the manual walk-through before the PR.

## Out of scope (other tasks)

- Saving the token across reloads, Log out clearing a saved token, an expired saved token on reload: US-1-T-12 (#74).
- Keeping reviewed rows after a 401 (declined 2026-11-24; the rows are discarded).
