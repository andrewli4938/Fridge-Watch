---
id: US-9-T-5
story: US-3.2
sprint: 3
assignee: Rin
estimate_hours: 3
---

# Hand off session rows to the review screen and swap mocks for the real product endpoint

## Description
Serves US-3.2 (Scan Multiple Products). Wires a "Review" button that passes all current session rows to Andrew's (US-2.4) review screen in the agreed scanned-row shape, and replaces the mock `GET /products/{barcode}` calls from US-3.2-T-4 with the real endpoint once riz pushes it (US-9-T-1). Out of scope: building the review screen itself (US-2.4), the camera/decode logic (US-3.2-T-3), and the session list UI (US-3.2-T-4).

## Specs
- **Scanned-row shape** (agree with Andrew before coding — document the agreed shape here):
  - Each row passed to the review screen must include at minimum: `barcode: string | null`, `name: string`, `category: "fridge" | "freezer" | "unknown"`, `food_type: string | null`.
  - Shape must be compatible with the `POST /items/batch` request body in `docs/api-contract.md`.
- **"Review" button** on `frontend/src/pages/ScannerPage.tsx`:
  - Disabled (or shows a warning) when the session list is empty.
  - When tapped with at least one row, navigates to the review screen route (agree route path with Andrew) and passes all session rows.
  - Rows with a blank name field are passed through; the review screen (US-2.4) is responsible for blocking save on unnamed rows.
- **Endpoint swap** (`frontend/src/services/productApi.ts` or equivalent):
  - Replace mock responses with real calls to `GET /products/{barcode}` once riz's backend is live.
  - 404 responses still produce a blank-name row (behaviour from T-4 unchanged).
  - Network errors show a non-blocking inline error on the row (do not crash the session).
- **Files touched**: `frontend/src/pages/ScannerPage.tsx`, `frontend/src/services/productApi.ts` (new or existing), coordination comment/PR with Andrew on route and row shape.

## Requirements
- The scanned-row shape passed to the review screen must be agreed with Andrew (US-2.4 assignee) before this task is merged.
- Row shape must be compatible with `POST /items/batch` in `docs/api-contract.md`.
- The "Review" button must be disabled when the session list is empty.
- No new runtime dependencies without team OK.
- Existing tests keep passing.
- Match `docs/api-contract.md` for endpoint paths and field names.

## Acceptance criteria
1. Andrew's review screen opens pre-filled with every row from the session list when "Review" is tapped.
2. The "Review" button is disabled (or shows a warning) when the session list is empty.
3. A real product scanned on a phone shows its real name and brand fetched from `GET /products/{barcode}` (not a mock), after riz's backend is live.
4. A barcode not found in the backend still produces a row with a blank name on the review screen.
5. A network error on the product lookup does not crash the session or the navigation to the review screen.
