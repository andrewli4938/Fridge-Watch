---
id: US-1-T-9
story: US-1
sprint: 2
assignee: Andrew L.
estimate_hours: 4
---

# Create an account from the login screen

## Description
Serves US-1 (Register, log in, and log out). A new user opens a register page from a link on the login screen and creates an account with an email and a password of at least 8 characters; bad input gets a clear message, and the backend keeps only a hash of the password. Out of scope: signing in with the new account and issuing a token (US-1-T-10), showing each user only their own food (US-1-T-11), staying logged in across reloads (US-1-T-12), email verification and password reset (not planned).
Spec: specs/004-user-registration/

## Specs
- `POST /auth/register` with `{"email": "sam@example.com", "password": "password123"}` returns `201` and `{"id": <int>, "email": "sam@example.com"}`. No token is needed to call it.
- The email is trimmed and lowercased before it is checked or saved: `"  Sam@Example.COM "` creates `sam@example.com`.
- Error responses, checked in this order, one at a time:
  - email not in `name@domain.tld` form (`sam`, `sam@`, `sam@example`, empty) → `400` `{"detail": "Enter a valid email address."}`
  - password shorter than 8 characters (7 fails, 8 passes; spaces count) → `400` `{"detail": "Password must be at least 8 characters."}`
  - email already registered in any letter case → `409` `{"detail": "An account with this email already exists."}`
- The `users` row stores `email` and `password_hash`. The hash is not the password, does not contain it, and differs for two users with the same password. Neither response nor log contains the password or the hash.
- Login page (`frontend/src/pages/Login.tsx`) shows a "Create an account" link that opens the register page.
- Register page (`frontend/src/pages/Register.tsx`) has an Email field, a Password field, a "Create account" button and a "Back to sign in" link.
- On `201` the app shows the login page with the notice "Account created. Sign in to continue." and the email field holding the saved email; the password field is empty. The user is not signed in.
- On `400` or `409` the register page shows the response's `detail` text in an alert and keeps the typed email.
- On any other failure (server down, `5xx`, `422`, no `VITE_API_URL`) the register page shows "Could not create your account. Please try again."
- While a request is in flight the "Create account" button is disabled.
- `registerUser(email, password)` in `frontend/src/api.ts` resolves with `{id, email}` on `201` and rejects with an `Error` carrying the message above otherwise.

## Requirements
- Match `docs/api-contract.md` (Auth → `POST /auth/register`): path, fields, status codes and `detail` strings exactly.
- No database schema change; use the existing `users` table and its unique `email`.
- Store only a salted one-way hash, made with `pwdlib[argon2]` as named in the contract. It is a new runtime dependency, so it needs team OK in the PR; no other new runtime dependencies (no frontend router).
- Two simultaneous registrations for the same email create one account; the other gets `409`.
- The register form must not use browser validation popups, so the user always sees the messages above.
- The existing login form keeps working as it does today (sign-in logic is US-1-T-10).
- Existing tests keep passing.

## Acceptance criteria
1. Registering a new email with an 8+ character password returns `201` with the id and the trimmed, lowercased email, and creates exactly one `users` row.
2. Registering an email that already exists, in a different case or with surrounding spaces, returns `409` with "An account with this email already exists." and creates no row.
3. Registering a malformed or empty email returns `400` with "Enter a valid email address." and creates no row.
4. Registering a 7-character password returns `400` with "Password must be at least 8 characters."; an 8-character password is accepted.
5. The stored `password_hash` is not equal to and does not contain the password, two users with the same password get different hashes, and the `201` body has only `id` and `email`.
6. The login page has a "Create an account" link that shows the register page, and the register page's "Back to sign in" link returns to the login page.
7. After a successful registration the login page shows "Account created. Sign in to continue." with the email filled in and the password empty.
8. When registration fails with `400` or `409`, the register page shows the server's message and still shows the typed email.
9. When the server cannot be reached, the register page shows "Could not create your account. Please try again."
10. The "Create account" button is disabled while a registration request is in progress, so a double click sends one request.
