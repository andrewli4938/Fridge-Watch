---
id: US-8-T-1
story: US-8
sprint: 3
assignee: Jennifer Wolfe
estimate_hours: 3
---

# Calculate effective expiration dates and food type default shelf life in backend/expiration.py

## Description
Serves US-8 (Calculate effective expiration dates). Implements pure business logic functions in `backend/expiration.py` to calculate the effective expiration date and expiration status (`fresh`, `expiring_soon`, `expired`, `unknown`) of food items based on category, USDA FoodKeeper-derived food type defaults, printed dates, and opened dates, accompanied by automated unit tests in `backend/tests/test_expiration.py`. Out of scope: The HTTP API endpoint for marking items as opened (`PATCH /items/{id}`, covered by US-8-T-2), frontend UI display in the inventory list (covered by US-8-T-3), and database migration/schema updates for new columns (covered by US-9-T-1).

## Specs
- Module location: `backend/expiration.py`.
- Food type default shelf-life mapping:
  - Export `DEFAULT_SHELF_LIFE: dict[str, dict[str, int]]` containing entries for all 9 allowed `food_type` values defined in `docs/api-contract.md`: `"dairy"`, `"eggs"`, `"meat"`, `"seafood"`, `"produce"`, `"leftovers"`, `"bread"`, `"drinks"`, `"other"`.
  - Each entry defines:
    - `"fridge_days"`: positive integer shelf-life days in refrigerator.
    - `"freezer_days"`: positive integer shelf-life days in freezer.
    - `"after_opening_days"`: positive integer shelf-life days once opened.
  - Sourced from USDA FoodKeeper guidelines using the conservative (shorter) end of standard ranges.
- Functions exported from `backend/expiration.py`:
  - `calculate_effective_expiration_date(item: Any = None, *, category: str | None = None, food_type: str | None = None, printed_expiration_date: date | None = None, opened_date: date | None = None, shelf_life_days: int | None = None, created_at: date | datetime | None = None, today: date | None = None) -> date | None`
    - Accepts an item object (e.g., SQLAlchemy `FoodItem` instance or duck-typed object) or explicit keyword arguments.
    - Evaluation rules (in priority order per `docs/planning/sprint3-plan.txt`):
      1. **Freezer items**: If `category.lower() == "freezer"` and item has a known `food_type` in `DEFAULT_SHELF_LIFE`, ignore `printed_expiration_date` and `opened_date`. Effective date is `added_date + freezer_days` (where `added_date` is `created_at.date()` or `today` if `created_at` is null).
      2. **Earliest of known dates**: For `"fridge"` and `"unknown"` categories:
         - If `opened_date` is present: calculate opened expiration as `opened_date + days_after_opening`, where `days_after_opening` is `shelf_life_days` (if provided) or the food type's `after_opening_days` default.
         - If both `printed_expiration_date` and opened expiration exist, effective date is `min(printed_expiration_date, opened_expiration)`.
         - If only one of `printed_expiration_date` or opened expiration exists, that date is the effective date.
      3. **Food type default**: If neither printed date nor opened date exists (or produces a date), and item has a known `food_type`, effective date is `added_date + fridge_days`. (Items in `"unknown"` category use fridge default).
      4. **No date fallback**: If no rule produces a date (e.g., no printed date, no opened date, and no recognized `food_type`), returns `None`.
  - `calculate_status(item: Any = None, *, effective_expiration_date: date | None = None, today: date | None = None) -> str`
    - Returns one of `"fresh" | "expiring_soon" | "expired" | "unknown"`.
    - If `effective_expiration_date` is `None` (or cannot be determined), returns `"unknown"`.
    - If `effective_expiration_date < current_date`, returns `"expired"`.
    - If `current_date <= effective_expiration_date <= current_date + timedelta(days=2)`, returns `"expiring_soon"`.
    - If `effective_expiration_date > current_date + timedelta(days=2)`, returns `"fresh"`.
    - `today` parameter defaults to `date.today()` if omitted, enabling deterministic testing.

## Requirements
- Match `docs/api-contract.md` field names, food types (`dairy`, `eggs`, `meat`, `seafood`, `produce`, `leftovers`, `bread`, `drinks`, `other`), and status values (`fresh`, `expiring_soon`, `expired`, `unknown`).
- Pure Python logic: no database calls, no network requests, and no external runtime dependencies outside the Python standard library (`datetime`, `typing`).
- Works cleanly when imported into `backend/main.py` where Rin's fallback handler calls `calculate_effective_expiration_date(item)` and `calculate_status(item)`.
- Automated tests written in `backend/tests/test_expiration.py` using `pytest`.
- Follow `docs/code-style.md`: PEP 8 naming, snake_case functions, type hints on all function signatures.

## Acceptance criteria
1. Given a freezer category item with a recognized food_type, `calculate_effective_expiration_date` returns `added_date + freezer_days` from `DEFAULT_SHELF_LIFE`, ignoring printed and opened dates.
2. Given a fridge or unknown category item with a printed expiration date earlier than its opened expiration date, `calculate_effective_expiration_date` returns the printed expiration date.
3. Given a fridge or unknown category item where `opened_date + shelf_life_days` (or food type `after_opening_days`) is earlier than `printed_expiration_date` (or when printed date is null), `calculate_effective_expiration_date` returns the opened expiration date.
4. Given a fridge or unknown category item with no printed date and no opened date, but a recognized food_type, `calculate_effective_expiration_date` returns `added_date + fridge_days`.
5. Given an item with no printed date, no opened date, and no recognized food_type, `calculate_effective_expiration_date` returns `None` and `calculate_status` returns `"unknown"`.
6. Given an item with an effective expiration date, `calculate_status` returns `"expired"` if the date is before today, `"expiring_soon"` if within 2 days of today, and `"fresh"` if more than 2 days in the future.
7. `DEFAULT_SHELF_LIFE` contains valid positive integer entries for `fridge_days`, `freezer_days`, and `after_opening_days` for all 9 contract food types: `"dairy"`, `"eggs"`, `"meat"`, `"seafood"`, `"produce"`, `"leftovers"`, `"bread"`, `"drinks"`, `"other"`.
