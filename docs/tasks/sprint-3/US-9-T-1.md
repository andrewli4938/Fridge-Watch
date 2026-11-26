---
id: US-9-T-1
story: US-9
sprint: 3
assignee: israel
estimate_hours: 8
---

# Add product barcode lookup, batch item creation, and database schema

## Description
Serves US-9 (Scan multiple products). Updates the backend database schema for barcode product data, adds `GET /products/{barcode}` with Open Food Facts lookup and database caching, and adds `POST /items/batch` to save multiple scanned items. Out of scope: barcode scanning UI and the item review screen.
Update the database schema to add nullable food_type and barcode columns to food_items, preserving existing rows, and create the products cache table with barcode, name, brand, food_type, and fetched_at. Quantity is request-only for POST /items/batch and is not stored in the database.

## Specs
- Database schema follows `docs/api-contract.md`:
  - Add nullable `food_type` and `barcode` columns to `food_items`. Existing rows retain their data and receive null values for these new fields.
  - Create `products` with `barcode` as the primary key and columns `name`, `brand`, `food_type`, and `fetched_at`.
  - Do not add `quantity` to `food_items`; batch quantity is request-only and results in separate item rows.
- `GET /products/{barcode}` returns `barcode`, `name` (brand plus product name), and `food_type` or null. Return 404 when Open Food Facts has no matching product. Cache successful lookups so a later request for the same barcode uses the stored product instead of fetching it again.
- `POST /items/batch` accepts a list of item data matching `POST /items`, with optional per-item `quantity` defaulting to 1. For each input, create that many separate food item records and return the created items as defined by the contract.
- Add backend tests in `backend/tests/` for schema migration/data preservation, product lookup and cache behavior, and batch creation.

## Requirements
- Match endpoint paths, fields, response shapes, and database columns in `docs/api-contract.md`.
- Keep existing food item and user data when applying the schema update to a database that already has rows.
- Do not store batch `quantity` on a food item or include it in item responses.
- Tests for Open Food Facts behavior must not depend on a live external service.
- No new runtime dependencies without team approval.
- Existing tests keep passing.

## Acceptance criteria
1. Applying the schema update to an existing database preserves existing food item data, adds nullable `food_type` and `barcode` fields, and creates the `products` table with the contract columns.
2. Given a barcode found by Open Food Facts, `GET /products/{barcode}` returns the contract response and stores the product in the cache; a repeated request returns the cached result without another external lookup.
3. Given a barcode not found by Open Food Facts, `GET /products/{barcode}` returns 404 and does not create a successful product cache entry.
4. Given a batch item with no quantity, `POST /items/batch` creates one food item; given quantity greater than one, it creates that many separate items with the submitted item data.
5. Batch-created items follow the contract response shape, and quantity is not stored as a food item field.
