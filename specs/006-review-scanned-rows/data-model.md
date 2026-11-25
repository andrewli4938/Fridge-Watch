# Data Model: Review Scanned Rows (US-7-T-1)

Frontend state only. No database or API change.

## HandoffRow (input, existing)

Defined and exported by `frontend/src/pages/ScannerPage.tsx` (US-9-T-5).

| Field | Type | Notes |
|---|---|---|
| `barcode` | `string \| null` | null for rows added by hand |
| `name` | `string` | `''` when the product was not found |
| `category` | `'fridge' \| 'freezer' \| 'unknown'` | the location picked while scanning |
| `food_type` | `string \| null` | from the product lookup |

## ReviewRow (new, `frontend/src/lib/reviewRows.ts`)

| Field | Type | Starts as | Rule |
|---|---|---|---|
| `id` | `string` | `review-<index>` | unique on the screen; React key and remove target |
| `barcode` | `string \| null` | handoff value | kept for saving, not editable |
| `name` | `string` | handoff value | may be blank here (US-7-T-2 blocks saving blank names) |
| `category` | `FoodCategory` | handoff value | one of fridge, freezer, unknown |
| `food_type` | `FoodType \| null` | handoff value if it is an allowed food type, else null | one of `FOOD_TYPES` or null |
| `printed_expiration_date` | `string` | `''` | `''` or `YYYY-MM-DD` (date input value) |
| `opened_date` | `string` | `''` | `''` or `YYYY-MM-DD` |
| `shelf_life_input` | `string` | `''` | raw text; valid when blank or a whole number ≥ 1 |

Dates use `''` for empty because that is what a date input gives back; US-7-T-2 turns `''` into
`null` and `shelf_life_input` into `shelf_life_days: number | null` for `POST /items/batch`.

## Derived values

- `hasNoDate(row)` = `printed_expiration_date === '' && opened_date === ''` → shows "No date".
- `orderForReview(rows)` = undated rows, then dated rows, each in original order.
- `isValidShelfLife(text)` = `text.trim() === ''` or `/^\d+$/` with value ≥ 1.

## FOOD_TYPES (new, `frontend/src/types/foodItem.ts`)

`dairy`, `eggs`, `meat`, `seafood`, `produce`, `leftovers`, `bread`, `drinks`, `other`
(copied from `docs/api-contract.md`).

## Lifecycle

Scanner Review → `toReviewRows(handoff)` → user edits/removes → (US-7-T-2: Save) or Back
(rows are discarded).
