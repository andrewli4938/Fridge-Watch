# Quickstart: Validate US-1-T-15

## Automated (no Google account needed)

```bash
uv pip install -r backend/requirements.txt     # or pip install; adds google-auth and requests
pytest backend/tests -v
cd frontend && npm run lint && npm run typecheck && npx vitest run && npm run build
```

Expected: every test passes, including `test_US_1_T_15_*` and `US-1-T-15 …`. Backend tests replace Google's check with a stub, and frontend tests stub `window.google`.

## Flag off (default)

With `VITE_GOOGLE_CLIENT_ID` unset, sign-in and create account look exactly like they do on `main`, and no request goes to `accounts.google.com`.

## Manual with a real Google client

**Prerequisites**:
- Rin or Jen creates an OAuth client (type "Web application") in Google Cloud.
- Authorized JavaScript origins: `http://localhost:5173` and the final domain.
- Set `GOOGLE_CLIENT_ID` in `backend/.env` and `VITE_GOOGLE_CLIENT_ID` in `frontend/.env.local` to the same ID.
- **Old local SQLite database**: its `password_hash` is still `NOT NULL` (migration 0004 skips SQLite, see [research.md](research.md#r4-migration-0004-nullable-password_hash)). Recreate it before testing a Google-only sign-up.
- **Supabase**: take a `pg_dump` first. Migration 0004 runs at backend startup.

**Steps**:
1. On sign-in, choose Continue with Google with a new Google account. The inventory opens. `GET /me` shows the Google email and name.
2. Log out, then use Continue with Google from create account. You reach the same account.
3. Register `you@gmail.com` with a password, then use Google with that address. You reach the same food, and the stored name is kept.
4. For the Google-only account from step 1, try email sign-in with any password. You see "Incorrect email or password."
5. Close the Google popup without choosing an account. There is no error, and you're still on the screen.
6. Reload after a Google sign-in. You stay signed in.

The `401` cases are checked by the automated tests (see [contracts/auth-google.md](contracts/auth-google.md)).
