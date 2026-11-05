ITEM (what the API returns for each food item)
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

ENDPOINTS
GET    /items          -> list of ITEM
POST   /items          -> send: name, category, printed_expiration_date, opened_date, shelf_life_days (last four optional)
DELETE /items/{id}     -> removes the item
POST   /auth/register  -> send: email, password
POST   /auth/login     -> send: email, password; returns a token

DATABASE
users:      id, email, password_hash
food_items: id, user_id, name, category, printed_expiration_date, opened_date, shelf_life_days, created_at
