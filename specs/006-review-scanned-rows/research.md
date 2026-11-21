# Research: Review Scanned Rows (US-7-T-1)

## R1. How the app moves between inventory, scanner and review

- **Decision**: A `screen` state in `App` (`'inventory' | 'scanner' | 'review'`) plus the handed-off rows in state. A "Scan food" button in the header opens the scanner; back buttons return to the inventory.
- **Rationale**: The app has no router; `App` already switches login/register views the same way. No new dependency, easy to test and explain.
- **Alternatives considered**: `react-router` (new dependency, needs team approval, more than one task needs); reading `window.location`/`history.state` that `ScannerPage` writes (works only in a browser, harder to test, couples to an address-bar side effect).

## R2. Where the editable rows live

- **Decision**: `ReviewPage` turns the `HandoffRow[]` it receives into `ReviewRow[]` once, in its initial state, and owns them from then on.
- **Rationale**: Edits belong to the review screen only; US-7-T-2 will add Save inside the same page. Keeping state in the page keeps `App` small.
- **Alternatives considered**: Lifting review rows into `App` (more props, no benefit until something outside the page needs them).

## R3. What counts as "No date"

- **Decision**: A row has no date when both `printed_expiration_date` and `opened_date` are empty. Shelf life alone does not count.
- **Rationale**: These are the two date fields the user sees. Shelf-life days only means something counted from an opened date (contract: "counts from opened_date").
- **Alternatives considered**: Asking the backend's expiration rules (`backend/expiration.py`) whether it could estimate a date (they also estimate from food type, so almost nothing would be flagged, defeating the purpose).

## R4. Ordering

- **Decision**: `orderForReview` returns undated rows, then dated rows, each group in its original scan order (two `filter` calls, which are stable). It runs on every render, so a row moves as soon as its date changes.
- **Rationale**: Simple, stable, matches FR-008. Date inputs change value once a full date is picked, so rows do not jump while typing a name.
- **Alternatives considered**: Sorting once on open (useless here, because every scanned row starts undated); `Array.prototype.sort` with a comparator (also stable, but two filters are easier to explain).

## R5. Shelf-life input

- **Decision**: Keep the raw text the user typed (`shelf_life_input`) and check it with `isValidShelfLife`: blank, or a whole number of at least 1. An invalid value shows "Enter whole days (1 or more)." and `aria-invalid`.
- **Rationale**: Keeping the raw text lets the field show what was typed (for example `2.5`) and flag it, instead of silently dropping it. US-7-T-2 converts valid text to a number when saving.
- **Alternatives considered**: Storing a number and rejecting keystrokes (hides mistakes, harder to test).

## R6. Food type values

- **Decision**: Add `FOOD_TYPES` (the contract's nine values) and `FoodType` to `frontend/src/types/foodItem.ts`. The select also has a "None" option (null).
- **Rationale**: The frontend has no list yet; the types file already holds contract shapes. US-7-T-3 and US-9-T-7 can reuse it.
- **Alternatives considered**: Defining the list inside `ReviewPage` (would be copied by later tasks).

## R7. Table layout on a phone

- **Decision**: A semantic `<table>` (one `<tr>` per row, labelled inputs) inside a horizontally scrollable wrapper.
- **Rationale**: The issue asks for a table; screen readers and tests can find rows by role; matches the inventory list, which also uses table rows.
- **Alternatives considered**: Stacked cards (better on very narrow phones, but not a table and harder to scan across rows).
