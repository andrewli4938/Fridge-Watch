---

description: "Task list for Stay Logged In Until You Log Out (US-1-T-12)"
---

# Tasks: Stay Logged In Until You Log Out (US-1-T-12)

**Input**: Design documents from `specs/010-stay-logged-in/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/saved-token.md, quickstart.md

**Tests**: Required. The constitution and `docs/tasks/sprint-2/US-1-T-12.md` need at least one test per acceptance criterion, named with the task ID, written first and failing before the code exists. Frontend only: `it('US-1-T-12 ACn …')`.

**Acceptance criteria used below** (the task file lists them with the same numbers):

| AC | Criterion |
|---|---|
| AC1 | After signing in, a page reload shows the inventory without the login page, and `GET /items` sends the saved token |
| AC2 | With no saved token, opening the app shows the login page and sends no `/items` request |
| AC3 | With a saved token, opening the app shows the inventory's loading state ("Loading your food…"), not the login page, until the food arrives |
| AC4 | "Log out" removes the saved token; reloading afterwards shows the login page and sends no `/items` request |
| AC5 | Signing in saves the new token, replacing any earlier one |
| AC6 | A saved token refused with `401` on opening shows the login page with "Please log in again." and removes the saved token; reloading again shows the login page without the notice |
| AC7 | A `401` later in the session (e.g. adding food) also removes the saved token |
| AC8 | If the server cannot be reached on opening, the saved token is kept and the inventory shows its load error with "Try again"; "Try again" then loads the food with that token |
| AC9 | When storage is blocked or the saved value is empty, the helpers never throw, nothing counts as saved, and sign-in still works for the open page |
| AC10 | Dev preview mode (no `VITE_API_URL`) saves no token |

**Organization**: Grouped by the spec's user stories. US1 = reload keeps me signed in (AC1–AC3, AC5, AC9), US2 = Log out really logs me out (AC4), US3 = expired sign-in goes to login (AC6–AC8). AC10 is in Polish. All of it is graded task US-1-T-12.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1, US2, US3 from spec.md
- Paths are from the repo root: `frontend/src/`

## Conventions for every task

- TypeScript: camelCase, named exports, `@/` imports, no new npm packages (use `fireEvent` from `@testing-library/react`).
- App tests use the shared `fetchMock`, `reply`, `deferredResponse`, `signIn`, `loadInventory` helpers at the top of `frontend/src/App.test.tsx`, with `vi.stubEnv('VITE_API_URL', 'http://localhost:8000')` and `vi.stubGlobal('fetch', fetchMock)` in `beforeEach` (see the `App token checks (US-1-T-11)` block).
- "A reload" in a test = `cleanup()` then `render(<App />)` again; the new `App` reads `localStorage` like a fresh page load.
- Never decode the token or check `exp` in the frontend (`docs/api-contract.md`: the frontend treats it as opaque).
- Do not change `frontend/src/api.ts`, `frontend/src/pages/Login.tsx`, `frontend/src/components/LogoutButton.tsx`, `frontend/src/components/ui/`, or anything in `backend/`.
- Exact strings (do not paraphrase):
  - `fridgewatch.accessToken` (storage key)
  - `Please log in again.` (existing login notice from US-1-T-11)
  - `Loading your food…` (existing loading text in `InventoryList.tsx`)
  - `Try again` (existing retry button)

---

## Phase 1: Setup

**Purpose**: Keep tests independent once sign-in is saved.

- [X] T001 In `frontend/src/test/setup.ts`, add `afterEach(() => localStorage.clear())` (import `afterEach` from `vitest`) with a comment: jsdom keeps `localStorage` for the whole file, so one test's sign-in would sign the next test in. Run `npm run test -- --run`; everything still passes.

---

## Phase 2: Foundational (`frontend/src/lib/savedToken.ts`)

**Purpose**: The only code that touches storage, with the "never throws" rule tested once.

- [X] T002 [P] Write failing tests in a new `frontend/src/lib/savedToken.test.ts`:
  - `it('US-1-T-12 AC5 saveToken saves and readSavedToken reads it back')`: `saveToken('abc')` → `readSavedToken()` is `'abc'` and `localStorage.getItem('fridgewatch.accessToken')` is `'abc'`; `saveToken('def')` replaces it.
  - `it('US-1-T-12 AC4 clearSavedToken removes it')`: after `saveToken('abc')`, `clearSavedToken()` → `readSavedToken()` is `null`.
  - `it('US-1-T-12 AC9 nothing saved or an empty value reads as null')` (edge case): empty storage → `null`; `localStorage.setItem('fridgewatch.accessToken', '')` → `null`.
  - `it('US-1-T-12 AC9 blocked storage never throws')` (edge case): `vi.spyOn(Storage.prototype, 'getItem' | 'setItem' | 'removeItem').mockImplementation(() => { throw new DOMException('blocked', 'SecurityError') })`; `readSavedToken()` returns `null`, and `saveToken('abc')` and `clearSavedToken()` do not throw. Restore the spies afterwards (`vi.restoreAllMocks()`).
- [X] T003 Create `frontend/src/lib/savedToken.ts` (makes T002 pass):
  - `const SAVED_TOKEN_KEY = 'fridgewatch.accessToken'` and a top comment: the token is kept until Log out or a refused request (US-1-T-12); some browsers throw on storage access, so every call is wrapped and a failure just means "not saved".
  - `export function readSavedToken(): string | null`: `try { return localStorage.getItem(SAVED_TOKEN_KEY) || null } catch { return null }`.
  - `export function saveToken(token: string): void`: `try { localStorage.setItem(SAVED_TOKEN_KEY, token) } catch { /* not saved: still signed in until reload */ }`.
  - `export function clearSavedToken(): void`: `try { localStorage.removeItem(SAVED_TOKEN_KEY) } catch { /* nothing to clear */ }`.

**Checkpoint**: `npx vitest run src/lib/savedToken.test.ts` passes.

---

## Phase 3: User Story 1 - A reload keeps me signed in (Priority: P1) 🎯 MVP

**Goal**: Signing in saves the token; opening the app with a saved token goes straight to the inventory (loading first) and uses that token.

**Independent Test**: Sign in, reload, and the inventory shows with the same token on `GET /items` and no login page in between.

### Tests for User Story 1 (write first, confirm they fail)

- [X] T004 [US1] In `frontend/src/App.test.tsx`, add a `describe('App staying signed in (US-1-T-12)')` block with the `beforeEach`/`afterEach` from "Conventions", then:
  - `it('US-1-T-12 AC1 a reload after signing in shows the inventory with the saved token')`: `loadInventory()` (token `abc`); `cleanup()`; `fetchMock.mockResolvedValueOnce(reply([milk]))`; `render(<App />)`; the `Milk` button appears, `Sign in` is not shown, and the last `/items` call has `headers` `{ Authorization: 'Bearer abc' }`. No `/auth/login` call after the reload.
  - `it('US-1-T-12 AC2 with nothing saved the app opens on the login page')`: `render(<App />)`; `Sign in` is shown and `fetchMock` was not called.
  - `it('US-1-T-12 AC3 a saved token opens on the loading inventory, not the login page')`: `localStorage.setItem('fridgewatch.accessToken', 'saved')`; `fetchMock.mockReturnValueOnce(deferredResponse().promise)` (never answers); `render(<App />)`; `Loading your food…` and the `My refrigerator` heading are shown immediately, `Sign in` is not.
  - `it('US-1-T-12 AC5 signing in replaces the saved token')`: `localStorage.setItem('fridgewatch.accessToken', 'old')`; open the app with `/items` → `401` so it lands on login; sign in with the login mock answering `def` and `/items` `[milk]`; `localStorage.getItem('fridgewatch.accessToken')` is `'def'`.

### Implementation for User Story 1

- [X] T005 [US1] In `frontend/src/App.tsx`:
  - `import { clearSavedToken, readSavedToken, saveToken } from '@/lib/savedToken'`.
  - Replace `const [isLoggedIn, setIsLoggedIn] = useState(false)` and the token line (and its "kept in memory only" comment) with: `// The access token from sign-in, saved in the browser until Log out or a refused request (US-1-T-12).` `const [token, setToken] = useState<string | null>(() => (isPreview ? null : readSavedToken()))` and then `const [isLoggedIn, setIsLoggedIn] = useState(token !== null)`. Keep `isLoading` starting as `!isPreview`, so a saved token shows the loading state.
  - In the `Login` `onSubmit`: when not preview, `const newToken = await loginUser(email, password)`, then `saveToken(newToken)` and `setToken(newToken)`.
  T004 passes (AC5 lands on login through the existing US-1-T-11 `401` handling).

**Checkpoint**: AC1–AC3 pass, and every existing test still passes.

---

## Phase 4: User Story 2 - Log out really logs me out (Priority: P1)

**Goal**: "Log out" forgets the saved token, so a reload or Back shows the login page.

**Independent Test**: Sign in, Log out, reload: login page, no `/items` request, storage key gone.

### Tests for User Story 2 (write first, confirm they fail)

- [X] T006 [US2] Add to the `App staying signed in (US-1-T-12)` block in `frontend/src/App.test.tsx`:
  - `it('US-1-T-12 AC4 logging out forgets the token, so a reload shows the login page')`: `loadInventory()`; click `Log out`; `localStorage.getItem('fridgewatch.accessToken')` is `null`; record `fetchMock.mock.calls.length`; `cleanup()`; `render(<App />)`; `Sign in` is shown and no new fetch call was made.

### Implementation for User Story 2

- [X] T007 [US2] In `frontend/src/App.tsx` `signOut()`, call `clearSavedToken()` next to `setToken(null)`, with a comment: Log out and every refused request forget the saved sign-in here. T006 passes.

**Checkpoint**: AC1–AC4 pass.

---

## Phase 5: User Story 3 - An expired sign-in sends me to login, not an error (Priority: P2)

**Goal**: A saved token the server refuses lands on login with "Please log in again." and is forgotten; a server outage keeps it.

**Independent Test**: Save a token, have `GET /items` answer `401`: login page with the notice and the key gone. Have it fail with a network error instead: load error with "Try again" and the key kept.

### Tests for User Story 3 (write first)

- [X] T008 [US3] Add to the `App staying signed in (US-1-T-12)` block in `frontend/src/App.test.tsx`:
  - `it('US-1-T-12 AC6 a refused saved token opens on login and is forgotten')`: `localStorage.setItem('fridgewatch.accessToken', 'expired')`; `/items` → `reply({ detail: 'Not authenticated' }, 401)`; `render(<App />)`; `Please log in again.` is shown and the key is `null`; `cleanup()`; `render(<App />)`; `Sign in` is shown, `Please log in again.` is not, and no new fetch call was made.
  - `it('US-1-T-12 AC7 a later 401 also forgets the saved token')`: `loadInventory()`; the next request (add food via the `Add food` dialog) answers `401`; `Please log in again.` is shown and the key is `null`.
  - `it('US-1-T-12 AC8 an unreachable server keeps the saved token')`: key `'saved'`; first `/items` → `mockRejectedValueOnce(new TypeError('Failed to fetch'))`; `render(<App />)`; the load error and `Try again` are shown and the key is still `'saved'`; `/items` → `[milk]`; click `Try again`; `Milk` appears and that call sent `Authorization: 'Bearer saved'`.
  T007 is already in, so AC6 and AC7 may pass at once: confirm each fails with `clearSavedToken()` taken out of `signOut()`. AC8 guards the opposite mistake: confirm it fails if `clearSavedToken()` is also called on a network error.

### Implementation for User Story 3

- [X] T009 [US3] No new code path: confirm the `401` on opening reaches `signOut('Please log in again.')` through the existing `fetchItems` → `UnauthorizedError` → `handleUnauthorized()` chain in `frontend/src/App.tsx`, and that the network-error branch only calls `setError`. If T008 shows a gap, fix it in `App.tsx` only.

**Checkpoint**: AC1–AC8 pass.

---

## Phase 6: Polish & verification

- [X] T010 [P] Add `it('US-1-T-12 AC10 preview mode saves no token')` to the `App staying signed in (US-1-T-12)` block: `vi.stubEnv('VITE_API_URL', '')`; `render(<App />)`; `signIn()`; `localStorage.getItem('fridgewatch.accessToken')` is `null` and `fetchMock` was not called. It should pass already (preview skips `loginUser`); confirm it fails if `saveToken` is called unconditionally.
- [X] T011 Update the comment above `const [session, setSession]` or any other comment in `frontend/src/App.tsx` that still says the token is kept in memory only.
- [X] T012 Run the full checks: `cd frontend && npm run lint && npm run typecheck && npm run test -- --run && npm run build`, and `.venv/bin/python -m pytest backend/tests -q` from the repo root (backend unchanged). Fix anything that fails without weakening a test.
- [X] T013 Walk through `specs/010-stay-logged-in/quickstart.md` "Manual check" steps 1–7 and note the result in the PR, including the `localStorage` trade-off from research R1. _(Checked by hand in the browser on 2026-11-24.)_
- [X] T014 Confirm each AC1–AC10 above has at least one test whose name starts with `US-1-T-12`, and that each fails with its implementation removed (constitution III, AGENTS.md rule 4). _(Done 2026-11-24. Added `US-1-T-12 AC9 sign-in still works when the browser blocks storage` to `App.test.tsx`, because the helper tests alone did not cover sign-in. Removing `clearSavedToken()` from `signOut()` fails AC4, AC6 and AC7; clearing on a network error fails AC8; saving in preview fails AC10; an unwrapped `saveToken` fails AC9. AC2 passes before and after: it guards against signing in with nothing saved.)_

---

## Dependencies & Execution Order

- Phase 1 (T001) before any test that signs in, or tests leak sign-ins into each other.
- Phase 2 (T002 → T003) → US1 (T004 → T005) → US2 (T006 → T007) → US3 (T008 → T009) → Polish.
- US2 and US3 need the saved token from T005; AC6 and AC7 need `clearSavedToken()` from T007.

## Parallel Opportunities

- T001 and T002 touch different files.
- T010 only adds a test and can be written alongside T008.
- Most other tasks edit `App.tsx` or `App.test.tsx`, so they run in order.

## Implementation Strategy

1. MVP = Phases 1–3: reload keeps you signed in. Don't open a PR here: until T007, Log out leaves the token saved, so the next person on that computer would be signed in as you.
2. Phase 4 makes Log out forget the token.
3. Phase 5 confirms expired and unreachable cases.
4. Phase 6 runs every check and the manual walk-through before the PR.

## Out of scope (other tasks)

- A server-side sign-out or token revocation, refresh tokens, an `httpOnly` cookie instead of `localStorage` (would need a contract change).
- Signing out other open tabs when one tab logs out.
