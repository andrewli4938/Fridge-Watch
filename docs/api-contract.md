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
| POST | `/auth/register` | `email`, `password` | |
| POST | `/auth/login` | `email`, `password` | a token |

## Database

| Table | Columns |
|---|---|
| `users` | `id`, `email`, `password_hash` |
| `food_items` | `id`, `user_id`, `name`, `category`, `printed_expiration_date`, `opened_date`, `shelf_life_days`, `created_at`, `food_type`, `barcode` |
| `products` | `barcode` (primary key), `name`, `brand`, `food_type`, `fetched_at` |