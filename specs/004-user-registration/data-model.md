# Data Model: User Registration (US-1-T-9)

No schema change. This feature writes to the existing `users` table (`backend/models.py`,
`docs/api-contract.md` → Database).

## User account (`users`)

| Field | Type | Rules |
|---|---|---|
| `id` | integer, primary key | Assigned by the database |
| `email` | string, `UNIQUE`, not null | Stored trimmed and lowercased; must match `name@domain.tld` |
| `password_hash` | string, not null | Argon2id hash with its own salt; never the password |

Relationships: one user owns many `food_items` (`food_items.user_id`). Not used by this task.

## Validation rules (in order, first failure wins)

| # | Rule | On failure |
|---|---|---|
| 1 | `email = email.strip().lower()` | (always applied, never fails) |
| 2 | Email matches `^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$` | `400` "Enter a valid email address." |
| 3 | `len(password) >= 8` (password not trimmed) | `400` "Password must be at least 8 characters." |
| 4 | No user with this normalized email | `409` "An account with this email already exists." |

## Lifecycle

`(none)` → **created** by `POST /auth/register`. This task has no update or delete.

## What is never stored or returned

- The plain password: not stored, not logged, not in any response.
- `password_hash`: stored, but never returned in any response.
