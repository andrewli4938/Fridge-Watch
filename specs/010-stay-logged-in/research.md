# Research: Stay Logged In Until You Log Out (US-1-T-12)

## R1. Where to keep the token

- **Decision**: `localStorage`, one key `fridgewatch.accessToken`.
- **Rationale**: The user chose "until Log out, across tabs and browser restarts" (spec FR-001,
  2026-11-24). `localStorage` is the browser built-in that does exactly that, with no dependency.
- **Alternatives considered**: `sessionStorage` (forgets on tab close; declined in the spec);
  an `httpOnly` cookie set by the server (safer against script injection, but needs a backend and
  contract change, so out of scope; worth a later story); IndexedDB (async and more code for one string).
- **Known trade-off**: Script running on the page can read `localStorage`. The app renders no
  user-supplied HTML, and the token expires after 24 hours. Note it in the PR.

## R2. Storage can throw

- **Decision**: `readSavedToken()`, `saveToken()` and `clearSavedToken()` each wrap their one
  storage call in `try`/`catch`. Read failures return `null`; save and clear failures do nothing.
- **Rationale**: Spec FR-008. Some browsers throw on `localStorage` access in private modes or when
  storage is full or disabled. Signing in must still work for the open page.

## R3. Opening the app with a saved token

- **Decision**: In `App.tsx`, `useState(() => (isPreview ? null : readSavedToken()))` for `token`,
  and `isLoggedIn` starts as `token !== null`. `isLoading` already starts `true` outside preview,
  so the inventory shows its loading state until `GET /items` answers.
- **Rationale**: Reading once during the first render avoids a flash of the login page (spec US1
  scenario 3). The existing load effect then runs with the token, exactly as after a sign-in.
- **Alternatives considered**: Read in a `useEffect` (renders the login page first, then flips).

## R4. An expired or invalid saved token

- **Decision**: No new code. The saved token goes out on `GET /items`; a `401` becomes
  `UnauthorizedError` (US-1-T-11), the load effect calls `handleUnauthorized()` →
  `signOut('Please log in again.')`, and `signOut()` now calls `clearSavedToken()`.
- **Rationale**: The contract says the frontend treats the token as opaque (spec FR-007), so the
  server decides. Reusing `signOut()` means Log out, a refused request and an expired saved token
  all clear the same way.
- **Alternatives considered**: Decode the JWT and check `exp` before sending (breaks the contract's
  "never reads the claims", and still needs the 401 path for revoked or wrong-key tokens).

## R5. Server unreachable on opening

- **Decision**: Unchanged behavior: `fetchItems` throws a plain `Error`, the inventory shows its
  error with Retry, and the token stays saved (spec FR-009).

## R6. Back after Log out

- **Decision**: No history handling. Log out clears the saved token, so any later page load
  (reload, Back into the app, a new tab) starts with no token and shows the login page.
  `ScannerPage`'s `pushState('/review')` entry does not change what `App` shows.
- **Test**: Unmount and render `App` again after Log out (a fresh page load in jsdom) and check the
  login page shows and no `/items` request is sent.

## R7. Tests and shared storage

- **Decision**: `frontend/src/test/setup.ts` clears `localStorage` after every test.
- **Rationale**: jsdom keeps `localStorage` for the whole test file. Without clearing it, a test
  that signs in would leave a token that signs the next test in, breaking existing tests that
  expect the login page first.
