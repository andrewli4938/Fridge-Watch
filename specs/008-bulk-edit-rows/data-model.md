# Data Model: Bulk Edit Selected Rows (US-7-T-3)

Screen state only.

| Name | Where | Type | Rule |
|---|---|---|---|
| `selectedIds` | `ReviewPage` state | `Set<string>` | ids of ticked review rows; removed rows are dropped |
| `BulkChanges` | `lib/reviewRows.ts` | `Partial<Pick<ReviewRow, 'category' \| 'food_type' \| 'opened_date'>>` | only these three fields can be bulk-applied |
| bulk location | `BulkActionBar` state | `FoodCategory \| ''` | `''` = nothing chosen → Apply disabled |
| bulk food type | `BulkActionBar` state | `'' \| 'none' \| FoodType` | `''` = nothing chosen; `'none'` applies `null` |
| bulk opened date | `BulkActionBar` state | `string` (`''` or `YYYY-MM-DD`) | `''` → Apply disabled |

`applyToSelected(rows, selectedIds, changes)` → rows, where each row in `selectedIds` is `{ ...row, ...changes }` and every other row is unchanged (the same object).
