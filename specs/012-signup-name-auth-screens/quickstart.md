# Quickstart: Validate US-1-T-14

## Prerequisites

- Backend running against a database migrated by US-1-T-13 (`users.name` exists). See `AGENTS.md`:
  `uvicorn backend.main:app --reload`
- `frontend/.env.local` has `VITE_API_URL` pointing at the backend.
- `cd frontend && npm ci && npm run dev`

## Automated

```bash
cd frontend && npm run lint && npm run typecheck && npx vitest run && npm run build
```

Expected: every test passes, including those named `US-1-T-14 …` in `Register.test.tsx`, `Login.test.tsx`, `AccountMenu.test.tsx`, `App.test.tsx` and `api.test.ts`.

## Manual (browser dev tools at 390 × 844, then on an iPhone)

1. **Name stored**: from the welcome page choose Create account. Enter the name "  Sam  ", a new email and a password of 8 or more characters, then submit. The sign-in screen shows "Account created". Check the stored name is `Sam`, either with `GET /me` after signing in or in the database (see [contracts/account-ui.md](contracts/account-ui.md)).
2. **No name**: create another account with Name left empty. It succeeds and the stored name is `null`.
3. **Kept on error**: create an account with an email that's already used. The error appears and Name, Email and Password keep their values.
4. **Look**: both account screens show the logo and the FridgeWatch name and have no horizontal scroll. Tapping a field on iPhone Safari does not zoom the page, and the email field opens the email keyboard.
5. **Back**: "Back to welcome" on each account screen shows the welcome page.
6. **Account menu**: once signed in, the top bar shows "Account" on inventory, scanner and review. Opening it shows "Log out". Escape or a tap outside closes it.
7. **Log out**: choose Log out. The welcome page shows, and a reload stays on the welcome page with no `/items` request.
8. **401 is unchanged**: after signing in, make the token invalid (for example, edit it in storage) and reload or add food. The sign-in screen shows "Please log in again.".
