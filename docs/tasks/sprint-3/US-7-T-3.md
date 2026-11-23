---
id: US-7-T-3
story: US-7
sprint: 3
assignee: Andrew L.
estimate_hours: 2
---

# Set location, food type, or opened date on selected rows at once

## Description
Serves US-7 (Review and confirm inventory entries). On the review screen the user can tick several rows and give them all the same location, food type or opened date in one step, for example moving everything from one scan into the freezer. Out of scope: the review table itself (US-7-T-1) and saving (US-7-T-2), both already on this branch; bulk changes to name, printed date, shelf life or quantity.
Spec: specs/008-bulk-edit-rows/ (tasks.md T001–T010)

## Specs
- **Selecting**: `ReviewPage` has a checkbox column. The header checkbox is "Select all", and each row has "Select row <n>". "Select all" is ticked only when every row is selected. Ticking it selects every row, and unticking it clears the selection.
- **Bar**: while one or more rows are selected, a bulk-action bar (`frontend/src/components/BulkActionBar.tsx`) shows "<n> selected" and a "Clear selection" button. With no rows selected, it is not shown.
- **Fields** in the bar, each with its own Apply button:
  - "Set location": Choose…, fridge, freezer, unknown. Button: "Apply location".
  - "Set food type": Choose…, None, then `dairy`, `eggs`, `meat`, `seafood`, `produce`, `leftovers`, `bread`, `drinks`, `other`. Button: "Apply food type".
  - "Set opened date": a calendar date. Button: "Apply opened date".
- **Apply buttons**: each is disabled until its field has a value. Pressing one changes that field on every selected row and on no other row. "None" removes the food type.
- **After Apply**: the same rows stay selected and the bar keeps its values. Rows that get an opened date lose their "No date" flag and move into the dated group (US-7-T-1 ordering), still selected.
- **Removing a selected row** lowers the count; at 0 the bar disappears.
- **Saving**: "Save all" (`POST /items/batch`, US-7-T-2) sends the rows with the applied values. While it is in progress, the checkboxes and every control in the bar are disabled, like the rest of the table.
- Pure helper the tests touch: `applyToSelected(rows, selectedIds, changes)` in `frontend/src/lib/reviewRows.ts`.

## Requirements
- Location and food type values come from `docs/api-contract.md`.
- Only location, food type and opened date can be changed in bulk.
- Selection and bulk changes stay on the review screen; nothing is sent to the server until "Save all".
- Keep US-7-T-1 and US-7-T-2 behavior and tests intact.
- Merge after US-7-T-1 (#93) and US-7-T-2, because this branch starts from them.
- Match `docs/api-contract.md`.
- No new runtime dependencies.
- Existing tests keep passing.

## Acceptance criteria
1. With no row selected there is no bulk-action bar; ticking rows shows it with "<n> selected".
2. "Select all" selects every row and unticking it clears them; "Clear selection" clears the selection and hides the bar.
3. "Apply location" gives every selected row the chosen location and leaves unselected rows unchanged.
4. "Apply food type" gives every selected row the chosen food type, or none for "None", and leaves unselected rows unchanged.
5. "Apply opened date" gives every selected row that date and leaves unselected rows unchanged; those rows lose "No date", move into the dated group, and stay selected.
6. Each Apply button is disabled until its field has a value.
7. Removing a selected row lowers the selected count, and the bar disappears when the count reaches 0.
8. Values applied in bulk are included in what "Save all" sends, and selection and the bar are disabled while it is in progress.
