# UI Contract: Bulk-action bar (US-7-T-3)

## `BulkActionBar` (`frontend/src/components/BulkActionBar.tsx`)

```ts
export interface BulkActionBarProps {
  selectedCount: number
  onApply: (changes: BulkChanges) => void
  onClear: () => void
}
```

Shown by `ReviewPage` only when `selectedCount > 0`.

| Element | Accessible name | Notes |
|---|---|---|
| Count | text "<n> selected" | |
| Clear | button "Clear selection" | calls `onClear` |
| Location | select "Set location" | "Choose…", fridge, freezer, unknown |
| Apply | button "Apply location" | disabled until a location is chosen → `onApply({ category })` |
| Food type | select "Set food type" | "Choose…", None, nine food types |
| Apply | button "Apply food type" | disabled until chosen → `onApply({ food_type })` (`null` for None) |
| Opened date | date input "Set opened date" | |
| Apply | button "Apply opened date" | disabled while empty → `onApply({ opened_date })` |

## Added to `ReviewPage`

- Header checkbox "Select all"; per-row checkbox "Select row <n>".
