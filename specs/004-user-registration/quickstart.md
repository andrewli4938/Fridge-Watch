# Quickstart: check registration works (US-1-T-9)

## Prerequisites

- `pwdlib[argon2]` approved by the team and listed in `backend/requirements.txt`.
- `DATABASE_URL` set (backend); `VITE_API_URL` in `frontend/.env.local` pointing at the backend.

## Automated checks

```bash
pip install -r backend/requirements.txt
pytest backend/tests -v -k US_1_T_9     # backend tests are named test_US_1_T_9_…
cd frontend && npm ci && npm run lint && npm run typecheck && npm test && npm run build
```

Expected: every `test_US_1_T_9_…` (pytest) and `US-1-T-9 …` (Vitest) test passes, and the full `pytest backend/tests` run stays green.

## Manual checks

Start both sides: `uvicorn backend.main:app --reload` and `cd frontend && npm run dev`.

| # | Do | Expect |
|---|---|---|
| 1 | Open the app, select "Create an account" | Register page with email, password, submit, "Back to sign in" |
| 2 | Register `Sam@Example.com ` with `password123` | Back on Login, success notice shown, email field shows `sam@example.com`, password empty |
| 3 | Register `sam@example.com` again | "An account with this email already exists." Email still filled in |
| 4 | Register `sam@example` | "Enter a valid email address." |
| 5 | Register a new email with `1234567` | "Password must be at least 8 characters." |
| 6 | Stop the backend, submit | "Could not create your account. Please try again." No blank screen |
| 7 | Double-click submit | Only one request in the browser's Network tab |

API-only checks with curl:

```bash
curl -i -X POST localhost:8000/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"new@example.com","password":"1234567"}'      # 400, short password
curl -i -X POST localhost:8000/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"new@example.com","password":"12345678"}'     # 201, {"id":…,"email":"new@example.com"}
```

## Check only the hash is stored

```sql
SELECT email, password_hash FROM users WHERE email = 'new@example.com';
```

Expect `password_hash` to start with `$argon2id$` and not contain `12345678`.
