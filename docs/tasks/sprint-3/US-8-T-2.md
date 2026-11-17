---
id: US-8-T-2
story: US-8
sprint: 3
assignee: Jennifer W.
estimate_hours: 3
---

# Mark item as opened with PATCH /items/{id} and recalculate status

## Description
Serves US-8 (Calculate effective expiration dates). Implements the `PATCH /items/{id}` endpoint in `backend/main.py` allowing a food item to be marked as opened by updating its `opened_date` (and optional `shelf_life_days`). Upon update, the backend reruns the expiration calculation engine (`backend/expiration.py`) to recalculate `effective_expiration_date` and `status`, returning the updated item. Out of scope: The frontend button component and UI wiring (`frontend/src/pages/InventoryList.tsx`, covered by Donovan in US-8-T-3), product lookup/barcode endpoints (covered by Riz in US-9-T-1), and database migration/schema changes (covered by US-9-T-1).

## Specs
- Endpoint: `PATCH /items/{id}` in `backend/main.py`.
- Request schema `ItemPatch` (Pydantic model):
  - `opened_date`: `date` (required, ISO format `YYYY-MM-DD`).
  - `shelf_life_days`: `int | None = None` (optional integer days food lasts once opened).
- Authentication & Authorization:
  - Uses `user_id: int = Depends(get_current_user_id)` to restrict operations to items owned by the authenticated user.
- Database Operation:
  - Queries `FoodItem` where `id == item_id` and `user_id == user_id`.
  - If no matching item exists, raises `HTTPException(status_code=404, detail="Item not found")`.
  - Updates `item.opened_date = payload.opened_date`.
  - If `payload.shelf_life_days is not None`, updates `item.shelf_life_days = payload.shelf_life_days`.
  - Commits changes to the database and refreshes the item instance.
- Expiration Recalculation:
  - Invokes `calculate_effective_expiration_date(item)` from `backend/expiration.py` to derive the new expiration date based on the newly set `opened_date`.
  - Invokes `calculate_status(item)` to determine the new status (`"fresh" | "expiring_soon" | "expired" | "unknown"`).
- Response:
  - Returns `200 OK` with `ItemResponse` containing all contract fields:
    `id`, `name`, `category`, `food_type`, `barcode`, `printed_expiration_date`, `opened_date`, `shelf_life_days`, `effective_expiration_date`, `status`.
- Error Handling:
  - Returns `404 Not Found` if `item_id` does not exist or belongs to another user.
  - Returns `422 Unprocessable Entity` if `opened_date` is missing or not a valid date.
- Testing:
  - Automated tests in `backend/tests/test_patch_item.py` using FastAPI `TestClient` with an in-memory SQLite database (`sqlite:///:memory:`).

## Requirements
- Match `docs/api-contract.md` item schema, types, and status values.
- Reuses `backend/expiration.py` logic; does not duplicate date calculation rules.
- Follow `docs/code-style.md`: snake_case functions, type hints on signatures, descriptive status codes.
- No new runtime dependencies.

## Acceptance criteria
1. Given an existing item owned by the user, sending `PATCH /items/{id}` with `{"opened_date": "YYYY-MM-DD"}` updates `opened_date`, recalculates `effective_expiration_date` and `status`, and returns `200 OK` with the updated item.
2. Given an existing item owned by the user, sending `PATCH /items/{id}` with both `opened_date` and `shelf_life_days` updates both fields and computes `effective_expiration_date` using the new shelf life days.
3. Given an item ID that does not exist in the database, sending `PATCH /items/{id}` returns `404 Not Found` with `{"detail": "Item not found"}`.
4. Given an item ID belonging to a different user, sending `PATCH /items/{id}` returns `404 Not Found` and does not modify the item.
5. Given a request body missing `opened_date` or containing an invalid date format, sending `PATCH /items/{id}` returns `422 Unprocessable Entity`.
