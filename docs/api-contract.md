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
  "category": "fridge",         // "fridge" | "freezer" (location; "unknown" removed)
  "category_id": null,          // optional custom category id, or null
  "food_type": "leftovers",     // one of the allowed food types, or null
  "barcode": null,
  "printed_expiration_date": null,
  "opened_date": "2026-10-24",
  "shelf_life_days": 5,         // counts from opened_date
  "expiration_override_date": null, // user manual override, or null
  "effective_expiration_date": "2026-10-29",  // derived, read-only (override wins); null = "No date"
  "status": "expiring_soon"     // "fresh" | "expiring_soon" | "expired" | "unknown"
}
```

Allowed `food_type`: `dairy`, `eggs`, `meat`, `seafood`, `produce`, `leftovers`, `bread`, `drinks`, `other`.
Allowed `category`: `fridge`, `freezer` (default `fridge`; `"unknown"` is rejected with `400`).

## Endpoints
| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/items` | none | list of Item |
| POST | `/items` | `name`, `category`, `category_id`, `food_type`, `barcode`, `printed_expiration_date`, `opened_date`, `shelf_life_days` (all optional except `name`; `"unknown"` rejected with `400`) | created Item |
| PATCH | `/items/{id}` | `name`, `food_type`, `category`, `category_id`, `printed_expiration_date`, `opened_date`, `shelf_life_days`, `expiration_override_date` (all optional; `null` clears `expiration_override_date`) | updated Item, with effective date recalculated |
| POST | `/items/batch` | list of items like `POST /items`, each with optional `quantity` (default 1); `"unknown"` rejected with `400` | list of created Items |
| GET | `/products/{barcode}` | none | `barcode`, `name` (brand + product name), `food_type` or null; checks USDA FoodData Central if Open Food Facts has no match before returning `404` |
| DELETE | `/items/{id}` | none | removes the item |
| GET | `/categories` | none | list of the user's custom categories (`id`, `name`, `parent`) |
| POST | `/categories` | `name` (1 to 30 chars, unique per user), `parent` (`"fridge"` \| `"freezer"`) | `201` with created category (`id`, `name`, `parent`) |
| DELETE | `/categories/{id}` | none | removes the category; its items move to `parent` with `category_id` cleared |
| POST | `/auth/register` | `email`, `password`, optional `name` | `201` with `id`, `email`; see [Auth](#auth) |
| POST | `/auth/login` | `email`, `password` | `200` with `access_token`, `token_type`; see [Auth](#auth) |
| POST | `/auth/google` | `credential` (Google ID token) | `200` with `access_token`, `token_type`; see [Auth](#auth) |
| GET | `/me` | none | `200` with `id`, `email`, `name`; see [Auth](#auth) |

## Auth

### Every `/items`, `/products`, `/categories`, and `/me` request

Send the token from `POST /auth/login` (or `POST /auth/google`) in a header:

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
{ "email": "sam@example.com", "password": "at-least-8-chars", "name": "Sam" }
```

- `email` is trimmed and lowercased before it is checked or stored, so `Sam@Example.com` and
  `sam@example.com` are the same account.
- `password` must be at least 8 characters. Only its hash is stored, never the password.
- `name` is optional and nullable. When provided, it is trimmed; if omitted, `null`, or blank,
  `null` is stored.

| Status | When | Body |
|---|---|---|
| `201` | Account created | `{ "id": 1, "email": "sam@example.com" }` |
| `400` | Email is not in `name@domain.tld` form | `{ "detail": "Enter a valid email address." }` |
| `400` | Password is shorter than 8 characters | `{ "detail": "Password must be at least 8 characters." }` |
| `409` | Email already has an account (any case) | `{ "detail": "An account with this email already exists." }` |

Registering does not log the user in; the app calls `POST /auth/login` next.

### `POST /auth/login`

Request body (JSON), same email/password shape as register:

```json
{ "email": "sam@example.com", "password": "at-least-8-chars" }
```

| Status | When | Body |
|---|---|---|
| `200` | Email and password match | `{ "access_token": "<JWT>", "token_type": "bearer" }` |
| `401` | Unknown email, Google-only account without a password, or wrong password (the same message for all) | `{ "detail": "Incorrect email or password." }` |

The response follows the OAuth2 bearer-token shape so the API can move to a full OAuth2 flow
later without the frontend changing how it stores or sends the token.

### `POST /auth/google`

Request body (JSON):

```json
{ "credential": "<Google ID token from Google Identity Services>" }
```

The server checks the token with Google: signature, expiry, issuer, and an audience equal to
`GOOGLE_CLIENT_ID`. It also requires `email_verified: true`. It then finds the user by normalized
email or creates one with `name` from the Google profile and `password_hash` `null`. An existing
user keeps their stored `name`; it is filled from Google only when it is `null`.
An existing user with a password is reached only when Google hosts the email: it ends in
`@gmail.com`, or the token has an `hd` (Google Workspace) claim.

| Status | When | Body |
|---|---|---|
| `200` | Token verified | `{ "access_token": "<JWT>", "token_type": "bearer" }` (same format as `POST /auth/login`) |
| `401` | `credential` missing or empty, token not valid for FridgeWatch, email missing or not verified, an existing password account whose email Google does not host, or Google sign-in not configured on the server | `{ "detail": "Could not verify Google sign-in." }` |

### `GET /me`

Requires a valid `Authorization: Bearer <access_token>` header.

| Status | When | Body |
|---|---|---|
| `200` | Valid token | `{ "id": 1, "email": "sam@example.com", "name": "Sam" }` (`name` is `string \| null`) |
| `401` | Missing or invalid token | `{ "detail": "Not authenticated" }` |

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
| `users` | `id`, `email`, `name` (nullable), `password_hash` (nullable) |
| `food_items` | `id`, `user_id`, `name`, `category` (`fridge` or `freezer`; existing `unknown` rows migrated to `fridge`), `category_id` (nullable), `printed_expiration_date`, `opened_date`, `shelf_life_days`, `expiration_override_date` (nullable), `created_at`, `food_type`, `barcode` |
| `categories` | `id`, `user_id`, `name` (1 to 30 characters, unique per user), `parent` (`fridge` or `freezer`), `created_at` |
| `products` | `barcode` (primary key), `name`, `brand`, `food_type`, `fetched_at` (also caches USDA results) |