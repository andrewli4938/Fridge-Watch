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
  "category": "fridge",         // "fridge" | "freezer" | "unknown"
  "printed_expiration_date": null,
  "opened_date": "2026-10-24",
  "shelf_life_days": 5,
  "effective_expiration_date": "2026-10-29",
  "status": "expiring_soon"     // "fresh" | "expiring_soon" | "expired" | "unknown"
}
```

## Endpoints

| Method | Path | Request | Response |
|---|---|---|---|
| GET | `/items` | none | list of Item |
| POST | `/items` | `name`, `category`, `printed_expiration_date`, `opened_date`, `shelf_life_days` (last four optional) | created Item |
| DELETE | `/items/{id}` | none | removes the item |
| POST | `/auth/register` | `email`, `password` | |
| POST | `/auth/login` | `email`, `password` | a token |

## Database

| Table | Columns |
|---|---|
| `users` | `id`, `email`, `password_hash` |
| `food_items` | `id`, `user_id`, `name`, `category`, `printed_expiration_date`, `opened_date`, `shelf_life_days`, `created_at` |
