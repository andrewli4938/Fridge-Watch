# Data Model: Stay Logged In Until You Log Out (US-1-T-12)

No server, table, column or migration changes.

## Saved token (browser `localStorage`)

| Key | Value | Written | Removed |
|---|---|---|---|
| `fridgewatch.accessToken` | The `access_token` string from `POST /auth/login`, unchanged and never decoded | After a successful sign-in (replaces any earlier one) | By `signOut()`: "Log out" or any `401` |

- An empty string or a missing key counts as "no saved token".
- At most one token is saved at a time.
- Preview mode never reads or writes it.

## App state on opening (`App.tsx`)

| Saved token | `token` | `isLoggedIn` | First screen |
|---|---|---|---|
| none / unreadable | `null` | `false` | Login page |
| present | the saved string | `true` | Inventory, loading; then food, the login page with "Please log in again." (on `401`), or the load error with Retry (server unreachable) |
