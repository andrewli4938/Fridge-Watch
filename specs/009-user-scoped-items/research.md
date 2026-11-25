# Research: Only Show Each User Their Own Fridge (US-1-T-11)

## R1. Reading the `Authorization` header

- **Decision**: `HTTPBearer(auto_error=False)` from `fastapi.security`, and raise our own 401.
- **Rationale**: Built into FastAPI (no dependency). With `auto_error=False` it returns `None` for a
  missing header, a scheme other than `Bearer`, or `Bearer` with nothing after it, so all three take
  the same path as a bad token. Raising ourselves guarantees the contract's exact body
  (`"Not authenticated"`) and `WWW-Authenticate: Bearer` header, whatever FastAPI's default is.
- **Alternatives considered**: `Header()` and splitting the string by hand (more code to explain,
  easy to miss `"Bearer "` with no token); `OAuth2PasswordBearer` (implies a form-based token URL the
  contract doesn't have).

## R2. Checking the token

- **Decision**: A pure helper `read_access_token(token: str) -> int | None` in `backend/auth.py`:
  `jwt.decode(token, SECRET_KEY, algorithms=["HS256"], options={"require": ["exp", "sub"]})`, catch
  `jwt.InvalidTokenError`, then `int(sub)` (catch `ValueError`). Returns the user id or `None`.
- **Rationale**: `InvalidTokenError` is the base class of expired, bad signature, malformed and
  missing-claim errors, so one `except` covers every case in the contract. Passing `algorithms`
  explicitly stops a token from choosing its own algorithm. A pure function is easy to unit-test
  without HTTP. A missing `SECRET_KEY` raises `RuntimeError`, as `create_access_token` does; both
  read it through one small `_secret_key()` helper.
- **Alternatives considered**: Raising `HTTPException` inside the helper (mixes HTTP into a pure
  function and makes it harder to test).

## R3. Token for a user that does not exist

- **Decision**: The dependency loads `db.get(User, user_id)`; `None` → 401 "Not authenticated".
- **Rationale**: Spec edge case. Without it, `POST /items` would store food for a missing user (a
  foreign-key error and a 500 on PostgreSQL). One primary-key lookup per request is cheap.
- **Alternatives considered**: Trust the signature alone (fails as above).

## R4. Where the dependency lives

- **Decision**: Keep the name `get_current_user_id` in `backend/auth.py` and give it
  `credentials` (from `HTTPBearer`) and `db` (from `get_db`) parameters.
- **Rationale**: All five item routes already `Depends(get_current_user_id)` and already filter by
  `user_id`, so per-user listing (FR-005), creation (FR-006) and cross-user 404 (FR-007) work with
  no route changes. `GET /products/{barcode}` adds `dependencies=[Depends(get_current_user_id)]`,
  since it does not use the id.
- **Alternatives considered**: Global middleware (would also guard `/auth/*` and need an allow-list).

## R5. Existing backend tests

- **Decision**: Tests for other features (`test_patch_item.py`, `test_items_batch.py`,
  `test_product_lookup.py`) set `app.dependency_overrides[get_current_user_id]` to return their
  user id and remove it afterwards. New `US-1-T-11` tests use real tokens from `POST /auth/login`
  and never override the dependency.
- **Rationale**: Those tests check patching, batching and lookup, not auth; overriding is FastAPI's
  standard way and leaves their assertions unchanged. The guard itself is tested for real.

## R6. How the frontend recognizes a 401

- **Decision**: `export class UnauthorizedError extends Error` in `frontend/src/api.ts`. Every
  inventory API function (`fetchItems`, `createItem`, `createItemsBatch`, `markItemOpened`, new
  `deleteItem`) and `getProduct` throws it on `401`, with the same message each throws today.
  Callers check `error instanceof UnauthorizedError`.
- **Rationale**: Keeping each function's existing message means its existing tests still pass,
  while one class gives `App` a single check. `DeleteButton` moves its `fetch` into a `deleteItem()`
  in `api.ts` so it can throw the same class and send the token like the others.
- **Alternatives considered**: Matching on message text (fragile); a global `fetch` wrapper or
  React context (more moving parts than four call sites need).

## R7. Returning to login

- **Decision**: One function in `App`, `signOut(notice: string | null)`: clears the token, the items
  and any load error, goes back to the inventory screen and the login view, and sets the login
  notice. "Log out" calls `signOut(null)`; a 401 anywhere calls `signOut('Please log in again.')`.
  `App`'s own calls (load, add, batch save) catch `UnauthorizedError` directly; `MarkAsOpenedButton`,
  `DeleteButton` and `ScannerPage` get an `onUnauthorized` prop that `App` wires to the same call.
- **Rationale**: One path means Log out and expiry behave the same, and clearing items stops the
  previous account's food from flashing for the next one. Calling it twice (two requests refused at
  once) only sets the same state twice.
- **Superseded test**: `App.test.tsx` "US-8-T-3 AC5 … after unauthorized failure" expects a 401 on
  mark-opened to show "sign in again" on the inventory. The spec (FR-010) replaces that: it now goes
  to login. Its `'unauthorized'` case is removed from that `it.each` and covered by a new
  `US-1-T-11` test; the `http` and `network` cases stay. Call this out in the PR.

## R8. Review screen on 401

- **Decision**: A refused batch save calls `signOut('Please log in again.')`; the reviewed rows are
  discarded (user's choice, 2026-11-24).
