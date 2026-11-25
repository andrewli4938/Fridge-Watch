# Feature Specification: Review Scanned Rows (US-7-T-1)

**Feature Branch**: `task/US-7-T-1`

**Created**: 2026-11-21

**Status**: Draft

**Input**: User description: "Tapping Review on the scanner opens an editable table of the scanned rows (name, location, food type, printed date, opened date, shelf-life days) with per-row remove; rows with no date are flagged and sorted first."

**Source**: GitHub issue #88 (task US-7-T-1), part of story #85 (US-7: Review and confirm inventory entries). Receives the rows that the scanner's Review button hands off (US-9-T-5). Saving the rows is US-7-T-2 (#89); changing several selected rows at once is US-7-T-3 (#90).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See everything I scanned on one review screen (Priority: P1)

After scanning several products, the user taps Review. A review screen opens with one editable row per scanned product, showing its name, location, food type, printed expiration date, opened date and shelf-life days. Values the scanner already knew (name, location, food type) are filled in; the rest are blank.

**Why this priority**: The review screen is where scanned guesses become accurate inventory. Without it, nothing the scanner collects can reach the fridge.

**Independent Test**: Scan or type two barcodes, tap Review, and confirm a review screen shows two rows with the scanned names, locations and food types filled in and the date fields blank.

**Acceptance Scenarios**:

1. **Given** the scan session has rows, **When** the user taps Review, **Then** the review screen opens with exactly one row per session row, in scan order within each group (see Story 3).
2. **Given** a scanned row with name "Greek Yogurt", location "fridge" and food type "dairy", **When** the review screen opens, **Then** that row shows those three values and blank printed date, opened date and shelf-life days.
3. **Given** a scanned row whose product was not found (blank name, no food type), **When** the review screen opens, **Then** the row is shown with an empty name field and no food type selected, ready to fill in.
4. **Given** a signed-in user on the inventory screen, **When** they choose to scan, **Then** the scanner opens, and from the review screen they can go back to the inventory.

---

### User Story 2 - Fix or remove any row before saving (Priority: P1)

On the review screen the user can change any of the six fields on any row, and can remove a row they do not want (for example a duplicate scan). Edits stay on the screen until the user leaves it.

**Why this priority**: Scanned names and guesses are often wrong or incomplete; editing each row is the point of the review step.

**Independent Test**: Open the review screen with three rows, rename one, set another's location and food type, enter dates and a shelf life on a third, remove one row, and confirm the screen shows exactly the edited values for the two remaining rows.

**Acceptance Scenarios**:

1. **Given** a row on the review screen, **When** the user changes its name, location, food type, printed date, opened date or shelf-life days, **Then** the row shows the new value and other rows are unchanged.
2. **Given** a row on the review screen, **When** the user taps that row's Remove, **Then** only that row disappears.
3. **Given** the review screen has one row, **When** the user removes it, **Then** the screen says there is nothing to review and offers a way back.
4. **Given** the location and food type fields, **When** the user opens them, **Then** they offer only the allowed values (locations: fridge, freezer, unknown; food types: dairy, eggs, meat, seafood, produce, leftovers, bread, drinks, other, or none).
5. **Given** the shelf-life days field, **When** the user types something that is not a whole number of at least 1 day, **Then** the field is shown as invalid, with a short message.

---

### User Story 3 - Rows with no date stand out first (Priority: P2)

Rows that have no printed expiration date and no opened date are marked "No date" and listed above rows that have a date, so the user sees at once which items still need one.

**Why this priority**: Missing dates are the most common gap after scanning, and a row without a date gives weaker expiration warnings. It improves the review but the screen is usable without it.

**Independent Test**: Open the review screen with three rows, give the middle row a printed date, and confirm the two undated rows are marked "No date" and listed above the dated row.

**Acceptance Scenarios**:

1. **Given** a row with neither a printed date nor an opened date, **When** the review screen shows it, **Then** it carries a visible "No date" flag.
2. **Given** a mix of dated and undated rows, **When** the review screen shows them, **Then** every undated row is listed above every dated row, and within each group rows keep their scan order.
3. **Given** a flagged row, **When** the user enters a printed date or an opened date, **Then** the flag disappears and the row moves down into the dated group; clearing both dates flags it and moves it back up.

---

### Edge Cases

- Every row coming from the scanner starts without dates, so on first open every row is flagged and the list is in scan order.
- A row with only a shelf-life (no printed or opened date) is still flagged "No date".
- Two rows with the same barcode (a duplicate scan) are both shown; the user can remove one.
- The Review button is already disabled when the session is empty (US-9-T-5), so the review screen never opens with zero rows; it can only reach zero by removing rows.
- Leaving the review screen (back to inventory) discards unsaved review rows; saving them is US-7-T-2.
- A blank name is allowed on this screen; blocking save on unnamed rows is US-7-T-2.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Tapping Review with at least one scanned row MUST open the review screen with one review row per scanned row.
- **FR-002**: Each review row MUST start with the scanned name, location and food type, and with blank printed date, opened date and shelf-life days. The barcode MUST be kept with the row (for saving later) but need not be editable.
- **FR-003**: Each review row MUST let the user edit name, location, food type, printed expiration date, opened date and shelf-life days.
- **FR-004**: Location MUST be one of fridge, freezer or unknown; food type MUST be one of the allowed food types in `docs/api-contract.md` or none.
- **FR-005**: Shelf-life days MUST accept only a whole number of at least 1, or blank; any other value MUST be shown as invalid.
- **FR-006**: Each review row MUST have a Remove control that removes only that row.
- **FR-007**: A row with neither a printed date nor an opened date MUST show a "No date" flag.
- **FR-008**: The review screen MUST list all flagged rows before all unflagged rows, keeping scan order within each group, and MUST update the order and flags as dates are entered or cleared.
- **FR-009**: The review screen MUST show a message and a way back when no rows remain.
- **FR-010**: A signed-in user MUST be able to open the scanner from the inventory screen and return from the scanner and from the review screen to the inventory.
- **FR-011**: The review screen MUST NOT save anything to the inventory in this task.

### Key Entities

- **Scanned row**: What the scanner hands to the review screen: barcode (or none), name (may be blank), location and food type (or none).
- **Review row**: A scanned row plus the user's edits: name, location, food type, printed expiration date, opened date, shelf-life days and the kept barcode. Lives only on the review screen until saved (US-7-T-2). Its fields match the item fields in `docs/api-contract.md`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user who has scanned 5 products can open the review screen and correct all their names and locations in under 2 minutes.
- **SC-002**: 100% of scanned rows appear on the review screen, and 0 rows appear that were not scanned.
- **SC-003**: A user can tell which rows still need a date without reading every row: all of them are at the top and marked.
- **SC-004**: Each acceptance scenario above is covered by at least one automated test whose name starts with `US-7-T-1`.

## Assumptions

- The scanned-row handoff shape (barcode, name, category, food_type) is the one US-9-T-5 already sends; this spec does not change it or `docs/api-contract.md`.
- "Location" on screen is the `category` field in the contract.
- The app gets a minimal in-app way to move between inventory, scanner and review screens, held in the app's own state, with no new dependency and no browser-history routing.
- "No date" means no printed date and no opened date. The server may still estimate an expiration from food type later; the flag only tells the user they have not given one.
- Review rows live only on screen; leaving the screen or reloading discards them.
- Saving (US-7-T-2), selecting rows and changing several at once (US-7-T-3), and blocking save on blank names (US-7-T-2) are out of scope.
