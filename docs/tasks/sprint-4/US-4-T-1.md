---
id: US-4-T-1
story: US-4
sprint: 4
assignee: Donovan T.
estimate_hours: 5
---

# Edit an inventory item and override its expiration date

## Description
Serves US-4 (Edit and remove inventory items). Add an edit form to the inventory screen, save the contract-defined editable fields through `PATCH /items/{id}`, and let a nullable manual expiration date override the calculated date. Out of scope: removing items, which is already implemented, and changing the API contract or database schema, which were completed separately.

## Specs
- An `Edit` action on each `InventoryRow` opens `EditFoodDialog` with the item's current `name`, location, `food_type`, `printed_expiration_date`, `opened_date`, `shelf_life_days`, and `expiration_override_date`.
- Saving calls `updateItem` in `frontend/src/api.ts`, which sends `PATCH /items/{id}` and replaces the matching item in `App`; canceling or a failed save leaves the stored row unchanged, and a failure displays a user-friendly message without closing the form.
- `ItemPatch` and `patch_item` in `backend/main.py` accept any subset of `name`, `food_type`, `category`, `category_id`, `printed_expiration_date`, `opened_date`, `shelf_life_days`, and `expiration_override_date`; omitted fields stay unchanged and an explicit `null` clears the override.
- `calculate_effective_expiration_date` in `backend/expiration.py` returns `expiration_override_date` before applying calculated expiration rules. The updated `ItemResponse` includes both the override and recalculated effective date/status.
- Automated coverage lives in `backend/tests/test_patch_item.py`, `backend/tests/test_expiration.py`, and frontend `*.test.tsx` files for the edit flow.

## Requirements
- Only the signed-in item's owner may update it; missing and other-user items return `404` without revealing ownership.
- Storage location and custom category changes use the existing category validation and ownership rules.
- Match `docs/api-contract.md`.
- No new runtime dependencies.
- Existing tests keep passing.

## Acceptance criteria
1. From the inventory screen, a user can open an edit form prefilled with the selected item's current editable values, cancel without changes, or save a valid edit that updates the displayed item.
2. `PATCH /items/{id}` saves any provided editable fields for the signed-in owner's item, preserves omitted fields, returns the complete updated item, and still returns `404` for a missing or other-user item.
3. A non-null `expiration_override_date` becomes the effective expiration date and drives status even when another expiration rule would produce a different date; sending `null` clears it and restores the calculated date.
4. The edit form sends authenticated contract-shaped data, prevents duplicate saves while pending, and keeps the form values and existing inventory row unchanged with a user-friendly message when saving fails.
