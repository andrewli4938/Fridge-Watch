# Feature Specification: Bulk Edit Selected Rows (US-7-T-3)

**Feature Branch**: `task/US-7-T-3`

**Created**: 2026-11-21

**Status**: Draft

**Input**: User description: "A bulk-action bar on the review screen applies a location, food type, or opened date to every selected row."

**Source**: GitHub issue #90 (task US-7-T-3), part of story #85 (US-7: Review and confirm inventory entries). Builds on the review screen (US-7-T-1, #88, `specs/006-review-scanned-rows/`) and Save all (US-7-T-2, #89, `specs/007-save-reviewed-rows/`).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Pick the rows I want to change together (Priority: P1)

Each row on the review screen has a checkbox. The user ticks the rows that share something, for example everything going in the freezer, or uses "Select all". While any row is selected, a bulk-action bar shows how many are selected.

**Why this priority**: Selecting rows comes before any bulk change.

**Independent Test**: Tick two of three rows and confirm the bar says "2 selected". Tick "Select all" and confirm it says "3 selected". Untick it and confirm the bar goes away.

**Acceptance Scenarios**:

1. **Given** no row is selected, **When** the review screen is shown, **Then** no bulk-action bar is shown.
2. **Given** the user ticks rows, **When** at least one is selected, **Then** a bar shows "<n> selected".
3. **Given** "Select all" is ticked, **When** it changes, **Then** every row is selected; unticking it clears the selection.
4. **Given** selected rows, **When** the user taps "Clear selection", **Then** no row is selected and the bar disappears.

---

### User Story 2 - Change location, food type or opened date on all selected rows at once (Priority: P1)

In the bar the user picks a location, a food type, or an opened date, and taps that field's "Apply". Every selected row takes that value; unselected rows don't change.

**Why this priority**: This is the time saver: after scanning ten items for the freezer, one change instead of ten.

**Independent Test**: Select two of three rows, choose location "freezer" and Apply; confirm exactly those two rows show freezer.

**Acceptance Scenarios**:

1. **Given** selected rows, **When** the user chooses a location and taps its Apply, **Then** every selected row gets that location and other rows keep theirs.
2. **Given** selected rows, **When** the user chooses a food type (or "None") and taps its Apply, **Then** every selected row gets it and other rows keep theirs.
3. **Given** selected rows, **When** the user picks an opened date and taps its Apply, **Then** every selected row gets that opened date, loses its "No date" flag and moves into the dated group (US-7-T-1 order), and other rows keep theirs.
4. **Given** a bulk field has no value chosen yet, **When** the bar is shown, **Then** that field's Apply is disabled.
5. **Given** a value was applied, **When** the change is done, **Then** the same rows stay selected so the user can apply another field.

---

### Edge Cases

- A selected row that is removed leaves the selection; the count goes down, and when it reaches 0 the bar disappears.
- Selection follows rows, not positions: when an opened date moves rows down the list, the same rows stay ticked.
- Bulk changes are only to location, food type and opened date. Name, printed date, shelf life and quantity are still edited per row.
- Applying is just an edit on screen; nothing is saved until "Save all" (US-7-T-2), which still checks every row.
- "Select all" is ticked only when every row is selected.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Each review row MUST have a selection checkbox, and the table MUST have a "Select all" checkbox.
- **FR-002**: The bulk-action bar MUST be shown only while at least one row is selected, with the text "<n> selected" and a "Clear selection" control.
- **FR-003**: The bar MUST offer location (fridge, freezer, unknown), food type (None or one of the allowed food types) and opened date, each with its own "Apply" that is disabled until a value is chosen.
- **FR-004**: Applying a field MUST set that field on every selected row and on no other row.
- **FR-005**: The selection MUST stay the same after applying, and MUST follow rows when they move.
- **FR-006**: Removing a selected row MUST drop it from the selection.
- **FR-007**: The bulk changes MUST be included in what "Save all" sends, like any per-row edit.

### Key Entities

- **Selection**: The set of review rows currently ticked. Lives only on the review screen.
- **Bulk change**: One field (location, food type or opened date) and its value, applied to every selected row.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Setting the location of 10 scanned rows takes at most 4 taps (select all, choose, apply) instead of 10 separate changes.
- **SC-002**: 0 unselected rows change when a bulk value is applied.
- **SC-003**: Each acceptance scenario above is covered by at least one automated test whose name starts with `US-7-T-3`.

## Assumptions

- Each bulk field has its own Apply, so choosing a value never changes rows by itself.
- The bulk fields keep their chosen values after Apply.
- Printed date, name, shelf life and quantity are not bulk-editable in this task.
- No server or contract change; the batch save from US-7-T-2 sends the edited rows.
