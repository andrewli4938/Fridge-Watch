# Quickstart: Stay Logged In Until You Log Out (US-1-T-12)

## Prerequisites

- Backend running as usual (`SECRET_KEY` in `backend/.env`); nothing new to install.
- `frontend/.env.local` has `VITE_API_URL=http://localhost:8000`.

## Automated checks

```bash
cd frontend && npm run test -- --run && npm run lint && npm run typecheck && npm run build
.venv/bin/python -m pytest backend/tests -q   # from the repo root; should be unchanged
```

## Manual check

1. `.venv/bin/uvicorn backend.main:app --reload` and `cd frontend && npm run dev`; open http://localhost:5173.
2. Sign in as `sam@example.com` / `password123`. Reload → the inventory shows (briefly "loading"), no login page.
3. Close the tab, open http://localhost:5173 in a new tab → still Sam's inventory.
4. DevTools → Application → Local Storage → `fridgewatch.accessToken` holds a token.
5. Click **Log out**. The key is gone. Reload → login page. Press Back → login page or the page
   before FridgeWatch, never the inventory.
6. Sign in again, then restart the backend with `SECRET_KEY=some-other-key-for-testing` and reload
   the page → login page with "Please log in again.", and the key is gone. Restart the backend
   normally and sign in → inventory.
7. Stop the backend while signed in and reload → inventory load error with Retry; the key is still
   there. Start the backend and click Retry → the food loads without signing in.
