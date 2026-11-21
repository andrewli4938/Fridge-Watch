# Data Model: User Login (US-1-T-10)

No table, column or migration changes.

## User (existing table `users`, read only)

| Field | Use in login |
|---|---|
| `id` | Put in the token's `sub` claim as a string |
| `email` | Looked up with the normalized email (`normalize_email()`: trimmed, lowercased) |
| `password_hash` | Checked with `password_hasher.verify(password, password_hash)` (Argon2, `pwdlib`) |

## Access token (not stored)

| Claim | Value |
|---|---|
| `sub` | `str(user.id)` |
| `exp` | Login time (UTC) + 24 hours |

Signed with HS256 and `SECRET_KEY`. The server does not keep a copy; checking it is US-1-T-11.

## Frontend state (`App`)

| State | Type | Set when | Cleared when |
|---|---|---|---|
| `token` | `string \| null` | A sign-in succeeds | Logout, or a page reload (memory only) |
