---
id: US-7-T-2
story: US-7
sprint: 3
assignee: Andrew L.
estimate_hours: 3
---

# Save all reviewed rows with POST /items/batch

## Description
Serves US-7 (Review and confirm inventory entries). The review screen gets a "Save all" button that adds every reviewed row to the inventory in one request. Each row gets a quantity, so one row can become several items. Saving is blocked until every row is ready, and a failed save keeps the user's edits. Out of scope: opening and editing the review screen (US-7-T-1, already built on this branch), and selecting rows to change several at once (US-7-T-3).
Spec: specs/007-save-reviewed-rows/ (tasks.md T001–T018)

## Specs
- **Quantity**: each row on `ReviewPage` has a "Qty" stepper starting at 1. "Decrease quantity for row <n>" and "Increase quantity for row <n>" change it by 1. The value ("Quantity for row <n>") stays within 1–99, and each button is disabled at its limit.
- **Request**: "Save all" sends one `POST /items/batch` with `Authorization: Bearer <access_token>`. The body has one entry per row: `name` (trimmed), `category`, `food_type`, `barcode`, `printed_expiration_date`, `opened_date`, `shelf_life_days` and `quantity`. A blank date or shelf life is sent as `null`, and shelf life is sent as a whole number. Example entry: `{"name": "Greek Yogurt", "category": "fridge", "food_type": "dairy", "barcode": "111", "printed_expiration_date": "2026-12-01", "opened_date": null, "shelf_life_days": null, "quantity": 3}`.
- **Success (`201`)**: the app shows the inventory with every returned item, one per unit of quantity, added to the items already there. Each shows the `effective_expiration_date` and `status` the server calculated.
- **Blocked**: "Save all" is disabled while any row's name is empty or only spaces. The screen then shows "Give every row a name before saving." and that row's name field has `aria-invalid="true"`. With names fine but any invalid shelf life (US-7-T-1 rule), it is disabled with "Fix the shelf life on every row before saving." With no rows left, there is no "Save all".
- **Failure**: on `401` the screen shows "Please sign in again to save your food." On any other failure (another status, a network error, a malformed or non-JSON reply, or no server configured) it shows "Could not save your food. Please try again." The message has `role="alert"`, and the user stays on the review screen with every row and edit unchanged.
- **In progress**: from the tap until the reply, the button reads "Saving…" and is disabled, and so are every row control and "Back to inventory", so no edit is made after the request is sent. They are enabled again if the save fails.
- Code the tests touch: `createItemsBatch()` in `frontend/src/api.ts`; `saveBlocker()` and `toBatchItems()` in `frontend/src/lib/reviewRows.ts`; the `onSave` prop of `ReviewPage`; `App`.

## Requirements
- `POST /items/batch` and its fields are used exactly as in `docs/api-contract.md`; quantity is never shown as an item field.
- The access token from sign-in (US-1-T-10) is sent with the request.
- No item is ever sent without a name.
- Keep the US-7-T-1 behavior (editing, remove, "No date" flag and order) and its tests intact.
- Merge after US-7-T-1 (#93), because this branch starts from it.
- Match `docs/api-contract.md`.
- No new runtime dependencies.
- Existing tests keep passing.

## Acceptance criteria
1. Every row starts at quantity 1; increase and decrease change it by 1 within 1–99, and each button is disabled at its limit.
2. While any row's name is empty or only spaces, "Save all" is disabled, "Give every row a name before saving." is shown, and that row's name is marked invalid.
3. While any shelf life is invalid, "Save all" is disabled with "Fix the shelf life on every row before saving."; when every row is named and valid, it is enabled.
4. "Save all" sends a single `POST /items/batch` with the bearer token and one entry per row containing the trimmed name, location, food type, barcode, dates or `null`, shelf life as a number or `null`, and quantity.
5. After a successful save, the inventory shows every returned item, including each copy from a quantity, with its calculated expiration date, alongside the existing items.
6. After a failed save, the review screen keeps every row and edit, showing "Please sign in again to save your food." for a 401 and "Could not save your food. Please try again." for any other failure.
7. While a save is in progress the button reads "Saving…" and is disabled, so tapping again sends no second request; the row controls and "Back to inventory" are disabled too, and are enabled again after a failed save.
8. With no rows left on the review screen, there is no "Save all" button.
