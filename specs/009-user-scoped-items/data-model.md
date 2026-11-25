# Data Model: Only Show Each User Their Own Fridge (US-1-T-11)

No table, column or migration changes.

## User (existing table `users`, read only)

| Field | Use here |
|---|---|
| `id` | Must exist for a token's `sub` to be accepted |

## FoodItem (existing table `food_items`)

| Field | Use here |
|---|---|
| `user_id` | Set from the token on `POST /items` and `POST /items/batch`; every read, patch and delete already filters on it. Rows saved before this change keep `user_id = 1`. |

## Access token (not stored; created by US-1-T-10)

| Claim | Check |
|---|---|
| signature | HS256 with `SECRET_KEY`; any other key or algorithm is refused |
| `exp` | Required; past → refused |
| `sub` | Required; a string of digits naming an existing `users.id`, else refused |

## Frontend state (`App.tsx`, memory only)

| State | On a 401 or Log out |
|---|---|
| `token` | `null` |
| `isLoggedIn` | `false` |
| `items`, `error` | cleared |
| `screen` | `'inventory'` |
| `notice` | `'Please log in again.'` on a 401, `null` on Log out |
