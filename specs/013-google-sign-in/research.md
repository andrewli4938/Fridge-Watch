# Research: Sign in with Google (US-1-T-15)

## R1. Verifying the Google ID token

- **Decision**: Use `google.oauth2.id_token.verify_oauth2_token(credential, google.auth.transport.requests.Request(), GOOGLE_CLIENT_ID)`. It checks the RS256 signature against Google's published keys, which it caches, along with `exp`, `aud == GOOGLE_CLIENT_ID` and `iss` in `{accounts.google.com, https://accounts.google.com}`. It raises `ValueError` on any failure. After that, our code requires `claims["email_verified"] is True` and reads `email` and the optional `name`.
- **Rationale**: This is Google's documented server-side check, and the user chose it on 2026-11-28. The transport needs `requests`, which the backend doesn't have (it uses `urllib`), so both packages go in `backend/requirements.txt`.
- **Testing**: Tests monkeypatch `backend.auth.id_token.verify_oauth2_token` to return claims or raise `ValueError`, so they never touch the network.
- **Alternatives considered**: PyJWT `PyJWKClient`. It needs `PyJWT[crypto]` and hand-written `iss` and `aud` checks, which is more security-sensitive code to explain.

## R2. Request and response shape (contract gap)

- **Decision**:
  - **Request**: `{"credential": "<Google ID token>"}`. `credential` is the name Google Identity Services uses in its callback, so the frontend passes it through unchanged.
  - **`200`**: `{"access_token": "<JWT>", "token_type": "bearer"}`, the same as `/auth/login`.
  - **`401`**: `{"detail": "Could not verify Google sign-in."}`. This is returned when `credential` is missing or empty, the token fails verification, `email_verified` is not true, the token has no email, or the server has no `GOOGLE_CLIENT_ID`.
- **Rationale**: One refusal status keeps the client simple, and the frontend always shows its own "Could not sign in with Google. Please try again." The request model gives `credential` a default of `""`, so a missing field gets the contract's 401 instead of FastAPI's 422. This matches how `RegisterRequest` avoids 422.
- **Alternatives considered**: `400` for a missing field and `401` for a bad token. Rejected because the frontend can't send a missing field, so a second status adds nothing.

## R3. Find or create

- **Decision**: `email = normalize_email(claims["email"])`, then `_find_user_by_email`. If the user exists and `user.name is None`, set `name = _normalize_name(claims.get("name"))`. If not, create `User(email, name=_normalize_name(claims.get("name")), password_hash=None)`. If two first-time sign-ins race (`IntegrityError` on commit), roll back and re-read the user that the other request created.
- **Rationale**: This follows the spec's FR-004 and FR-005 and the user's same-email decision, and reuses register's helpers. The race handling mirrors what register already does.

## R4. Migration 0006: nullable `password_hash`

- **Decision**: Add `PASSWORD_OPTIONAL_MIGRATION_VERSION = "0006_password_hash_nullable"`. On `connection.dialect.name == "postgresql"`, run `ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL` when `users` exists. On every dialect, record the version once. Change the model to `nullable=True`, so newly created databases (tests, fresh SQLite) are already nullable.
- **Rationale**: This is the user's choice on 2026-11-28. Supabase is the shared database that matters. SQLite can't drop `NOT NULL` without rebuilding the table, and rebuilding risks `food_items` data. An old laptop SQLite database will refuse a Google-only sign-up (500) until it is recreated, which quickstart documents.
- **Safety**: `DROP NOT NULL` changes no row. Take a `pg_dump` before running it on Supabase (sprint plan rule).

## R5. Email login with a Google-only account

- **Decision**: In `/auth/login`, when `user.password_hash is None`, run `verify_password(payload.password, DUMMY_PASSWORD_HASH)` and return 401 `"Incorrect email or password."`. This is the same as the unknown-email branch, so timing and message don't reveal that the account exists.
- **Rationale**: This is already in the contract's 401 row ("Google-only account without a password"). Passing `None` to the hasher would raise an error and return a 500.

## R6. Frontend: Google Identity Services and the flag

- **Decision**:
  - `components/GoogleSignInButton.tsx` takes `{ clientId, onCredential }`. On mount it adds `<script src="https://accounts.google.com/gsi/client" async>` once, unless `window.google?.accounts?.id` already exists. Then it calls `google.accounts.id.initialize({ client_id, callback: ({ credential }) => onCredential(credential) })` and `google.accounts.id.renderButton(div, { type: 'standard', text: 'continue_with', shape: 'pill', width })`.
  - If the script fails to load, the component renders nothing.
  - `App.tsx` reads `import.meta.env.VITE_GOOGLE_CLIENT_ID`. When it is empty, or in preview mode, it passes no Google props, so the pages render exactly as before. That is the flag.
- **Rationale**: Using no npm package keeps the dependency count down. Google's own rendered button satisfies Google's branding rules. When the user cancels, the callback never fires, so there is nothing to show, which meets FR-008.
- **Testing**: Tests set a stub `window.google.accounts.id` whose `renderButton` adds a test button, and whose `initialize` keeps the callback so a test can call it with a fake credential.
- **Alternatives considered**: `@react-oauth/google`. Rejected because it is another npm dependency for about 30 lines of glue code.

## R7. Signing in after Google

- **Decision**: `googleSignIn(credential)` in `api.ts` POSTs to `/auth/google` and returns `access_token`. Any failure, whether network, non-200 or a bad body, throws `"Could not sign in with Google. Please try again."`. `App.tsx` does what Login's `onSubmit` does after `loginUser`: `saveToken`, `setToken`, `setNotice(null)`, `setIsLoading(true)`, `setIsLoggedIn(true)`. The pages show a thrown error in their existing `alert`.
- **Rationale**: This is the sprint plan's "same token, same frontend save function" rule, so Rin's session change covers both sign-ins.
- **Overlap**: PR #115 (US-1-T-14) edits the same pages and `App.tsx`. Branch from `main`. Whichever merges second runs `git merge origin/main` and resolves the conflict.
