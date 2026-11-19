# Quickstart: User Login (US-1-T-10)

## Prerequisites

- `pip install -r backend/requirements.txt` (adds `PyJWT`).
- `SECRET_KEY` set in `backend/.env` (see `.env.example`).
- `frontend/.env.local` has `VITE_API_URL=http://localhost:8000`.

## Automated checks

```bash
pytest backend/tests -v -k US_1_T_10
cd frontend && npm run test -- --run && npm run lint && npm run typecheck
```

## Manual check

1. `uvicorn backend.main:app --reload` and `cd frontend && npm run dev`; open http://localhost:5173.
2. Register `sam@example.com` / `password123` (or use an existing account).
3. Sign in with `  Sam@Example.COM ` / `password123` → the inventory shows.
4. In the browser's network tab, the `GET /items` request has `Authorization: Bearer <token>`.
5. Log out, sign in with `password124` → "Incorrect email or password.", email still filled in.
6. Sign in with `nobody@example.com` → the same message.
7. Stop the backend and sign in → "Could not sign in. Please try again."

## API check

```bash
curl -s -X POST localhost:8000/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"sam@example.com","password":"password123"}'
# {"access_token":"eyJ...","token_type":"bearer"}
```
