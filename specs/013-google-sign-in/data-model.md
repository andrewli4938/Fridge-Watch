# Data Model: Sign in with Google (US-1-T-15)

## `users` (changed)

| Column | Before | After |
|---|---|---|
| `id` | Integer PK | unchanged |
| `email` | String, unique, not null | unchanged; stored normalized (`strip().lower()`) |
| `name` | String, nullable (US-1-T-13) | unchanged; set from Google only on create, or when it is still `NULL` |
| `password_hash` | String, **not null** | String, **nullable**. `NULL` means a Google-only account |

**Migration `0004_password_hash_nullable`**:
- **PostgreSQL**: `ALTER TABLE users ALTER COLUMN password_hash DROP NOT NULL`, when `users` exists.
- **SQLite**: no statement; the version is only recorded.
- Runs once. Changes no rows.

## Rules

- **Password check.** An account with a `NULL` `password_hash` can't pass a password check. `/auth/login` treats it like an unknown email.
- **Google sign-in, new email.** Creates a user with `email` (normalized), `name` (`_normalize_name(claims.name)`) and `password_hash = NULL`.
- **Google sign-in, existing email.** Uses that row and never touches `password_hash`. `name` is filled from Google only when it is `NULL`.
- **Verified email required.** An unverified Google email never creates or signs into an account.

## Google ID token claims (not stored)

| Claim | Use |
|---|---|
| `aud` | must equal `GOOGLE_CLIENT_ID` (checked by `google-auth`) |
| `iss` | `accounts.google.com` or `https://accounts.google.com` (checked by `google-auth`) |
| `exp` | not expired (checked by `google-auth`) |
| `email` | required; normalized and used to find or create the user |
| `email_verified` | must be `true` |
| `name` | optional profile name |
