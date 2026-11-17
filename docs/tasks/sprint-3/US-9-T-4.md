---
id: US-9-T-4
story: US-3.2
sprint: 3
assignee: Rin
estimate_hours: 4
---

# Build the scan session list and location picker on the same screen as the camera

## Description
Serves US-3.2 (Scan Multiple Products). Adds the scan session list and an adding-to location picker to the scanner screen built in US-3.2-T-3. Each barcode decode (camera or manual) triggers `GET /products/{barcode}`, appends a row to the list, and inherits the current picker value as its location. Out of scope: the camera/decode/fallback logic (US-3.2-T-3), handoff to the review screen (US-3.2-T-5), and end-to-end phone testing (US-3.2-T-6).
Spec: `specs/006-scan-session-list/`, `specs/007-location-picker/`

## Specs
- **Session list** (`frontend/src/components/ScanSessionList.tsx`):
  - Displayed on the same screen as the camera feed without navigating away.
  - Each row contains: barcode (string), product name (string or blank), location (from picker at time of scan).
  - Rows appear in scan order, newest at the bottom.
  - On a successful `GET /products/{barcode}` lookup: row shows the product name and brand from the response.
  - On a failed lookup (404 or network error): row's name field is blank and focused immediately so the user can type a name. The barcode is still stored on the row.
  - Scanning the same product twice (after the debounce window in T-3) produces two separate rows.
  - Each row has a remove button that deletes only that row.
  - "Add item manually" button adds a blank row (no barcode, blank name, focused name field).
  - Use `GET /products/{barcode}` with a mock response until US-3.2-T-5 connects the real endpoint.
- **Location picker** (`frontend/src/components/LocationPicker.tsx`):
  - Three options: `Fridge`, `Freezer`, `Unknown`.
  - Default value on mount: `Unknown`.
  - Changing the picker does **not** retroactively update rows already in the list; only newly added rows inherit the new value.
  - The picker value maps to the `category` field values in `docs/api-contract.md`: `"fridge"`, `"freezer"`, `"unknown"`.
- **Product lookup shape** (from `docs/api-contract.md`): `GET /products/{barcode}` returns `{ barcode, name, food_type | null }` or 404.
- **Files touched**: `frontend/src/components/ScanSessionList.tsx` (new), `frontend/src/components/LocationPicker.tsx` (new), `frontend/src/pages/ScannerPage.tsx` (compose the new components).

## Requirements
- Location values sent with each row must match the `category` allowed values in `docs/api-contract.md`: `"fridge"`, `"freezer"`, `"unknown"`.
- A failed product lookup must still produce a row; never silently drop a scan.
- Match `docs/api-contract.md` for the `GET /products/{barcode}` response shape.
- No new runtime dependencies without team OK.
- Existing tests keep passing.
- Follow `docs/code-style.md`: PascalCase components, camelCase variables, named exports.

## Acceptance criteria
1. After a successful camera or manual decode, a row appears in the session list within 1 second, showing the product name from the lookup.
2. When `GET /products/{barcode}` returns 404, a row still appears with a blank, focused name field and the barcode value retained.
3. The session list and camera feed are both visible on the same screen simultaneously (no tab switching).
4. The location picker defaults to `Unknown` when the scanner screen first opens.
5. A row added after changing the picker to `Freezer` carries `category: "freezer"`; rows added before the change are unaffected.
6. Tapping remove on a row deletes only that row; all other rows remain in order.
7. Tapping "Add item manually" adds a blank row with no barcode and a focused name field.
8. Scanning the same product barcode twice (after the debounce window) produces two separate rows in the list.
