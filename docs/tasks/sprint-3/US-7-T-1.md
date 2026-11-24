---
id: US-7-T-1
story: US-7
sprint: 3
assignee: Andrew L.
estimate_hours: 4
---

# Open the review screen with scanned rows and edit each row

## Description
Serves US-7 (Review and confirm inventory entries). Tapping Review on the scanner opens a review screen where every scanned row can be checked, corrected or removed before saving, and rows still missing a date are flagged and listed first. Signed-in users reach the scanner from the inventory. Out of scope: saving the rows with `POST /items/batch` and blocking unnamed rows (US-7-T-2), selecting rows and changing several at once (US-7-T-3), the scanner itself and its handoff (US-9-T-5).
Spec: specs/006-review-scanned-rows/ (tasks.md T001–T023)

## Specs
- **Inventory → scanner**: a "Scan food" button in the app header (next to Log out), shown only on the inventory, shows `ScannerPage`; a "Back to inventory" button above it returns to the inventory. Logging out always lands on the login screen, and the next sign-in starts on the inventory.
- **Scanner → review**: `ScannerPage`'s existing `onReview(rows: HandoffRow[])` (each `{ barcode, name, category, food_type }`) opens `ReviewPage` (`frontend/src/pages/ReviewPage.tsx`, props `rows`, `onBack`) with exactly those rows.
- **Review table**: heading "Review scanned food"; columns Name, Location, Food type, Printed date, Opened date, Shelf life (days); one table row per scanned row. Inputs are labelled `<Field> for row <n>`, where n is the display position starting at 1. For example: "Name for row 1".
- **Starting values**: name, location (`category`) and food type come from the scan; printed date, opened date and shelf life start blank. An unfound product starts with an empty name. Any food type not in the contract's list is shown as "None".
- **Allowed values**: Location is `fridge`, `freezer` or `unknown`. Food type is "None" or one of `dairy`, `eggs`, `meat`, `seafood`, `produce`, `leftovers`, `bread`, `drinks`, `other`. Dates are calendar dates.
- **Shelf life**: blank, or a whole number from 1 to 3650 (10 years; much larger values overflow the server's date math). Anything else (`0`, `2.5`, `-3`, `abc`, `5 days`, `3651`) gets `aria-invalid="true"` and the message "Enter whole days (1 to 3650)."
- **Remove**: each row has a "Remove row <n>" button that removes only that row. With no rows left, the screen shows "Nothing to review." and keeps the Back button.
- **No date**: a row with no printed date and no opened date shows a "No date" badge, even when it has a shelf life.
- **Order**: all "No date" rows come before dated rows, each group in scan order. The order updates as soon as a date is entered or cleared.
- **Back**: "Back to inventory" on the review screen returns to the inventory and discards the review rows without sending any request.
- Pure helpers in `frontend/src/lib/reviewRows.ts`: `toReviewRows`, `isValidShelfLife`, `hasNoDate`, `orderForReview`. `FOOD_TYPES` lives in `frontend/src/types/foodItem.ts`.

## Requirements
- Field names and allowed values follow the Item in `docs/api-contract.md` (`category`, `food_type`, `printed_expiration_date`, `opened_date`, `shelf_life_days`), so US-7-T-2 can send rows to `POST /items/batch` as they are.
- Use the `HandoffRow` shape and `onReview` prop that `ScannerPage` already has; don't edit `ScannerPage.tsx` (US-9) or `frontend/src/components/ui/`.
- Screen switching is plain state in `App`; no router.
- Nothing is saved or sent to the server in this task.
- The table scrolls sideways inside its own box at phone width (375 px); the page itself does not scroll sideways.
- Match `docs/api-contract.md`.
- No new runtime dependencies.
- Existing tests keep passing.

## Acceptance criteria
1. On the inventory, "Scan food" shows the scanner, and the scanner's "Back to inventory" returns to the inventory. "Scan food" is not shown on the scanner or review screen.
2. Tapping Review with scanned rows opens the review screen with one row per scanned row. Each row shows its scanned name, location and food type, with blank printed date, opened date and shelf life.
3. A row whose product was not found shows an empty name and food type "None".
4. Each of the six fields can be changed on any row, and changing one row leaves the other rows unchanged.
5. Location offers exactly fridge, freezer and unknown; food type offers exactly "None" plus the nine contract food types.
6. A shelf life of `0`, `2.5`, `abc` or `3651` is marked invalid with "Enter whole days (1 to 3650)."; a blank shelf life, `5` or `3650` is valid.
7. "Remove row <n>" removes only that row, and removing the last row shows "Nothing to review." with a way back.
8. A row with neither a printed date nor an opened date shows "No date", including when it has a shelf life.
9. Rows marked "No date" are listed before dated rows, keeping scan order within each group. Entering a date on a flagged row moves it into the dated group; clearing it moves it back.
10. "Back to inventory" on the review screen returns to the inventory without sending any request.
