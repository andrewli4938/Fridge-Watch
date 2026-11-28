# Contract: POST /auth/google and the frontend pieces (US-1-T-15)

This text replaces the `POST /auth/google` section of `docs/api-contract.md` in this PR.

## `POST /auth/google`

Request body (JSON):

```json
{ "credential": "<Google ID token from Google Identity Services>" }
```

The server checks the token with Google: signature, expiry, issuer, and an audience equal to `GOOGLE_CLIENT_ID`. It also requires `email_verified: true`. It then finds the user by normalized email or creates one, with `name` from the Google profile and `password_hash` `null`. An existing user keeps their stored `name`; it is filled from Google only when it is `null`.

| Status | When | Body |
|---|---|---|
| `200` | Token verified | `{ "access_token": "<JWT>", "token_type": "bearer" }` (same format as `POST /auth/login`) |
| `401` | `credential` missing or empty, token not valid for FridgeWatch, email missing or not verified, or Google sign-in not configured on the server | `{ "detail": "Could not verify Google sign-in." }` |

The `users` table row in the contract already reads `password_hash (nullable)`, and the `/auth/login` 401 row already covers "Google-only account without a password". Both stay unchanged.

## Configuration

| Variable | Where | Meaning |
|---|---|---|
| `GOOGLE_CLIENT_ID` | backend env (Render, `backend/.env`) | OAuth client ID the token's `aud` must match |
| `VITE_GOOGLE_CLIENT_ID` | frontend env (Vercel, `frontend/.env.local`) | Same ID. **Empty means the Google button is hidden (the flag).** |

## Frontend

### `googleSignIn(credential: string): Promise<string>` in `frontend/src/api.ts`

POSTs `{ credential }` to `{VITE_API_URL}/auth/google` and returns `access_token`. On a network error, a status other than 200, or a body without a string `access_token`, it throws `Error('Could not sign in with Google. Please try again.')`.

### `GoogleSignInButton` in `frontend/src/components/GoogleSignInButton.tsx`

```ts
interface GoogleSignInButtonProps {
  clientId: string
  onCredential: (credential: string) => void
}
```

It loads `https://accounts.google.com/gsi/client` once, initializes with `client_id: clientId`, and renders Google's "Continue with Google" button into a container (`data-testid="google-sign-in"`). It renders nothing if the script fails to load.

### `Login` and `Register`

New optional prop `onGoogleCredential?: (credential: string) => Promise<void>` and `googleClientId?: string`. When both are set, the page shows an "or" divider and `GoogleSignInButton` below the form. If `onGoogleCredential` rejects, the page shows the error message in its existing `alert`. When either prop is missing, the page renders exactly as before.
