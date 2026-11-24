# Feature Specification: Save Reviewed Rows (US-7-T-2)

**Feature Branch**: `task/US-7-T-2`

**Created**: 2026-11-21

**Status**: Draft

**Input**: User description: "Save all sends every row in one POST /items/batch with a per-row quantity stepper, blocks saving while any row has no name, and returns to the inventory showing the new items with their calculated dates."

**Source**: GitHub issue #89 (task US-7-T-2), part of story #85 (US-7: Review and confirm inventory entries). Builds on the review screen from US-7-T-1 (#88, `specs/006-review-scanned-rows/`). Uses the batch save that US-9-T-1 added. Bulk actions on selected rows are US-7-T-3 (#90).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Save everything I reviewed in one tap (Priority: P1)

After checking the rows on the review screen, the user taps "Save all". Every row is added to their inventory at once, and they land back on the inventory, where the new items appear with their expiration dates and statuses already worked out.

**Why this priority**: This is what turns a scanning session into real inventory. Without it, the review screen is a dead end.

**Independent Test**: Open the review screen with two named rows, give one a printed date, tap "Save all", and confirm the inventory shows both new items, the dated one with its expiration date.

**Acceptance Scenarios**:

1. **Given** a review screen with named rows, **When** the user taps "Save all", **Then** all rows are sent together in a single save request with their name, location, food type, barcode, printed date, opened date and shelf life.
2. **Given** the save succeeds, **When** the system answers, **Then** the app returns to the inventory and the new items appear alongside the existing ones, with the expiration dates and statuses the system calculated.
3. **Given** a row with leading or trailing spaces in its name, **When** it is saved, **Then** the spaces are trimmed.
4. **Given** a row with blank dates or a blank shelf life, **When** it is saved, **Then** those fields are saved as "not given".

---

### User Story 2 - Add several of the same item (Priority: P1)

Each row has a quantity stepper, starting at 1. The user can raise it when they bought more than one (for example 3 yogurts) instead of scanning each one. Saving creates that many separate items.

**Why this priority**: Buying several of one product is common, and scanning the same barcode repeatedly is slow.

**Independent Test**: Set a row's quantity to 3, save, and confirm three items with that name appear in the inventory.

**Acceptance Scenarios**:

1. **Given** a new review row, **When** the screen shows it, **Then** its quantity is 1.
2. **Given** a row's quantity, **When** the user taps increase or decrease, **Then** the quantity goes up or down by 1, never below 1 or above 99.
3. **Given** a row with quantity 3, **When** the user saves, **Then** the request asks for 3 of that row and the inventory shows 3 separate items.

---

### User Story 3 - Saving is blocked until every row is ready (Priority: P1)

If any row has no name (or only spaces), or has a shelf life that is not whole days, "Save all" is disabled and the screen says why. Unnamed rows are highlighted so the user can find them.

**Why this priority**: The inventory can't hold an item without a name, and a failed or partial save would lose the user's review work.

**Independent Test**: Open the review screen with one unnamed row, confirm "Save all" is disabled with a message, type a name, and confirm it becomes enabled.

**Acceptance Scenarios**:

1. **Given** any row with a blank name, **When** the screen is shown, **Then** "Save all" is disabled, the message "Give every row a name before saving." is shown, and that row's name field is marked invalid.
2. **Given** any row with an invalid shelf life, **When** the screen is shown, **Then** "Save all" is disabled and the message "Fix the shelf life on every row before saving." is shown.
3. **Given** every row is named and valid, **When** the screen is shown, **Then** "Save all" is enabled.
4. **Given** no rows are left, **When** the screen is shown, **Then** there is no "Save all".

---

### User Story 4 - A failed save keeps my work (Priority: P2)

If the save fails (the server is down, the sign-in expired, or something unexpected happens), the user stays on the review screen with every edit intact and sees a readable message, so they can try again.

**Why this priority**: Losing a whole review to a network blip would be painful, but failures are rare.

**Independent Test**: Make the save fail, tap "Save all", and confirm the review screen still shows every row and edit, with an error message, and that "Save all" works again.

**Acceptance Scenarios**:

1. **Given** the save fails, **When** the system answers, **Then** the review screen stays open with all rows and edits unchanged, and the message "Could not save your food. Please try again." is shown.
2. **Given** the save is refused because the sign-in expired, **When** the system answers, **Then** the message is "Please sign in again to save your food."
3. **Given** a save is in progress, **When** the user taps "Save all" again, **Then** no second request is sent; the button shows "Saving…" and is disabled until the answer arrives.

---

### Edge Cases

- A name made of only spaces counts as blank.
- Quantity can't go below 1 or above 99; the stepper buttons are disabled at those limits.
- If the save succeeds, nothing from the review screen is kept; scanning again starts a new session.
- After a failed save the user can still edit, remove rows and go back to the inventory.
- A duplicate scan and a quantity of 2 both give two items; neither is merged.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Each review row MUST have a quantity, starting at 1, changed with increase and decrease controls within 1 to 99.
- **FR-002**: "Save all" MUST be disabled while any row's name is blank after trimming, or any row's shelf life is invalid (rules from US-7-T-1), and MUST show the reason.
- **FR-003**: Rows with a blank name MUST be marked invalid once saving is blocked for that reason.
- **FR-004**: "Save all" MUST send every row in one request to the batch save in `docs/api-contract.md`, with the trimmed name, location, food type, barcode, printed date, opened date, shelf life in days and quantity. Blank dates and shelf life MUST be sent as "not given".
- **FR-005**: On success the app MUST add the returned items to the inventory and show the inventory.
- **FR-006**: On failure the app MUST keep the review screen and all edits, and show "Please sign in again to save your food." when the sign-in is refused, or "Could not save your food. Please try again." otherwise.
- **FR-007**: While a save is in progress, "Save all" MUST be disabled and read "Saving…".
- **FR-008**: The signed-in user's access token MUST be sent with the save request.

### Key Entities

- **Review row** (from US-7-T-1): gains a quantity (whole number 1–99, default 1).
- **Batch item**: What is sent for one review row: the item fields in `docs/api-contract.md` plus quantity.
- **Saved item**: What the system returns for each created item, with calculated expiration date and status.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A user can save a reviewed session of 5 rows in one tap and see them in the inventory within 2 seconds.
- **SC-002**: 0 items are ever saved without a name.
- **SC-003**: After a failed save, 100% of the user's edits are still on screen.
- **SC-004**: Each acceptance scenario above is covered by at least one automated test whose name starts with `US-7-T-2`.

## Assumptions

- The batch save in `docs/api-contract.md` (`POST /items/batch`) is used as written; quantity is request-only and makes separate items. This spec does not change the contract.
- The save is all-or-nothing on the server: either every row is saved or none is.
- 99 is a practical upper limit for one row's quantity; the server only requires at least 1.
- An invalid shelf life blocks saving too, since it can't be sent as whole days.
- In preview mode (no server configured) saving shows the failure message; preview support is not part of this task.
- Selecting rows and bulk changes are US-7-T-3.
