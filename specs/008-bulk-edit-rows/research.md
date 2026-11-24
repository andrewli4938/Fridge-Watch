# Research: Bulk Edit Selected Rows (US-7-T-3)

## R1. How selection is stored

- **Decision**: `useState<Set<string>>` of row ids in `ReviewPage`; toggling makes a new `Set`.
- **Rationale**: Ids are stable (`review-<index>`) while positions change with the No-date order, so selection follows rows (FR-005). A `Set` makes "is selected?" a one-liner.
- **Alternatives considered**: A `selected: boolean` on each `ReviewRow` (would leak into `toBatchItems`' input and the row type that Save uses).

## R2. Apply-on-change vs an Apply button

- **Decision**: One "Apply" button per field; it is disabled until that field has a value.
- **Rationale**: Choosing from a list never changes many rows by accident, and each field can be applied on its own, as the issue says ("a location, food type, or opened date").
- **Alternatives considered**: Applying as soon as a value is picked (one tap fewer, but easy to misfire on many rows); one Apply for all three fields (unclear which fields are applied).

## R3. Food type "None"

- **Decision**: The bulk food-type select starts on a placeholder "Choose…" (value `''`), then "None" (value `none`, applied as `null`), then `FOOD_TYPES`.
- **Rationale**: The placeholder must differ from "None", otherwise "set food type to None" can't be told apart from "nothing chosen".

## R4. The pure helper

- **Decision**: `applyToSelected(rows, selectedIds, changes: BulkChanges)`, where `BulkChanges = Partial<Pick<ReviewRow, 'category' | 'food_type' | 'opened_date'>>`, returns new rows with `changes` spread into the selected ones only.
- **Rationale**: Testable without rendering, and the type itself limits bulk changes to the three allowed fields.

## R5. Select all

- **Decision**: Header checkbox "Select all", `checked` when every row is selected (and rows exist). Clicking selects all ids, or clears them when all are already selected.
- **Rationale**: Common pattern, simple to explain; no indeterminate state needed.

## R6. Removing a selected row

- **Decision**: `removeRow` also deletes the id from `selectedIds`.
- **Rationale**: Keeps "<n> selected" truthful (FR-006).
