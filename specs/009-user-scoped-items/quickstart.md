# Quickstart: Only Show Each User Their Own Fridge (US-1-T-11)

## Prerequisites

- `pip install -r backend/requirements.txt` (nothing new).
- `SECRET_KEY` set in `backend/.env`.
- `frontend/.env.local` has `VITE_API_URL=http://localhost:8000`.

## Automated checks

```bash
pytest backend/tests -v            # all, then: -k US_1_T_11
cd frontend && npm run test -- --run && npm run lint && npm run typecheck
```

## Manual check

1. `uvicorn backend.main:app --reload` and `cd frontend && npm run dev`; open http://localhost:5173.
2. Register and sign in as `sam@example.com`; add "Milk". Log out.
3. Register and sign in as `alex@example.com`; the inventory is empty. Add "Eggs"; only Eggs shows.
4. Log out and sign in as Sam: only Milk shows.
5. In the network tab, deleting an item and scanning a barcode both send `Authorization: Bearer …`.
6. Change `SECRET_KEY` in `backend/.env` and restart the backend, then click Retry or add food →
   the login page shows "Please log in again." Sign in again → the inventory loads.

## API check

```bash
curl -si localhost:8000/items | head -n 1                           # HTTP/1.1 401
curl -s  localhost:8000/items -H 'Authorization: Bearer nonsense'   # {"detail":"Not authenticated"}
TOKEN=$(curl -s -X POST localhost:8000/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"sam@example.com","password":"password123"}' | python3 -c 'import json,sys;print(json.load(sys.stdin)["access_token"])')
curl -s localhost:8000/items -H "Authorization: Bearer $TOKEN"      # only Sam's items
```
