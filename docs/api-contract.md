# FridgeWatch API Contract

This is the source of truth for the API and database shape (constitution principle V).
Frontend code is written against it and backend code implements it. Change this file
**before** changing code, and announce the change in the team group chat.

All JSON field names are `snake_case`.

## Item

What the API returns for each food item:

```jsonc
{
  "id": 1,
  "name": "Leftover pasta",
  "category": "fridge",         // "fridge" | "freezer" | "unknown" (location)
  "food_type": "leftovers",     // one of the allowed food types, or null
  "barcode": null,
  "printed_expiration_date": null,
  "opened_date": "2026-10-24",
  "shelf_life_days": 5,         // counts from opened_date
  "effective_expiration_date": "2026-10-29",  // derived, read-only; null = "No date"
  "status": "expiring_soon"     // "fresh" | "expiring_soon" | "expired" | "unknown"
}
```

Allowed `food_type`: `dairy`, `eggs`, `meat`, `seafood`, `produce`, `leftovers`, `bread`, `drinks`, `other`.

## Endpoints
| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/items` | none | list of Item |
| POST | `/items` | `name`, `category`, `food_type`, `barcode`, `printed_expiration_date`, `opened_date`, `shelf_life_days` (all optional except `name`) | created Item |
| PATCH | `/items/{id}` | `opened_date`, `shelf_life_days` (optional, mark as opened) | updated Item |
| POST | `/items/batch` | list of items like `POST /items`, each with optional `quantity` (default 1) | list of created Items |
| GET | `/products/{barcode}` | none | `barcode`, `name` (brand + product name), `food_type` or null; 404 if not found |
| DELETE | `/items/{id}` | none | removes the item |
| POST | `/auth/register` | `email`, `password` | `201` with `id`, `email`; see [Auth](#auth) |
| POST | `/auth/login` | `email`, `password` | `200` with `access_token`, `token_type`; see [Auth](#auth) |

## Auth

### Every `/items` and `/products` request

Send the token from `POST /auth/login` in a header:

```
Authorization: Bearer <access_token>
```

If the header is missing, or the token is malformed, has a bad signature or is expired, the
response is `401` with the header `WWW-Authenticate: Bearer` and this body:

```json
{ "detail": "Not authenticated" }
```

The `/auth/*` endpoints do not need a token.

### `POST /auth/register`

Request body (JSON):

```json
{ "email": "sam@example.com", "password": "at-least-8-chars" }
```

- `email` is trimmed and lowercased before it is checked or stored, so `Sam@Example.com` and
  `sam@example.com` are the same account.
- `password` must be at least 8 characters. Only its hash is stored, never the password.

| Status | When | Body |
|---|---|---|
| `201` | Account created | `{ "id": 1, "email": "sam@example.com" }` |
| `400` | Email is not in `name@domain.tld` form | `{ "detail": "Enter a valid email address." }` |
| `400` | Password is shorter than 8 characters | `{ "detail": "Password must be at least 8 characters." }` |
| `409` | Email already has an account (any case) | `{ "detail": "An account with this email already exists." }` |

Registering does not log the user in; the app calls `POST /auth/login` next.

### `POST /auth/login`

Request body (JSON), same shape as register:

```json
{ "email": "sam@example.com", "password": "at-least-8-chars" }
```

| Status | When | Body |
|---|---|---|
| `200` | Email and password match | `{ "access_token": "<JWT>", "token_type": "bearer" }` |
| `401` | Unknown email or wrong password (the same message for both) | `{ "detail": "Incorrect email or password." }` |

The response follows the OAuth2 bearer-token shape so the API can move to a full OAuth2 flow
later without the frontend changing how it stores or sends the token.

### The token

- A JWT signed with HS256 using the `SECRET_KEY` environment variable.
- Claims: `sub` is the user's `id` as a string; `exp` is 24 hours after login.
- The frontend treats it as opaque: it stores it and sends it, and never reads the claims.

### Libraries (team approval requested in the PR for this change)

- `pwdlib[argon2]` hashes and verifies passwords (Argon2).
- `PyJWT` creates and checks tokens.

## Database

| Table | Columns |
|---|---|
| `users` | `id`, `email`, `password_hash` |
| `food_items` | `id`, `user_id`, `name`, `category`, `printed_expiration_date`, `opened_date`, `shelf_life_days`, `created_at`, `food_type`, `barcode` |
| `products` | `barcode` (primary key), `name`, `brand`, `food_type`, `fetched_at` |