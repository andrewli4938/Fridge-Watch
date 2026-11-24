# Data Model: Save Reviewed Rows (US-7-T-2)

No database or API change.

## ReviewRow (extended, `frontend/src/lib/reviewRows.ts`)

US-7-T-1 fields, plus:

| Field | Type | Starts as | Rule |
|---|---|---|---|
| `quantity` | `number` | `1` | whole number, `1 ≤ quantity ≤ MAX_QUANTITY` (99); changed only by the stepper |

## NewBatchItem (new, `frontend/src/types/foodItem.ts`)

One entry of the `POST /items/batch` body (`docs/api-contract.md`):

| Field | Type | From the review row |
|---|---|---|
| `name` | `string` | `name.trim()` (never blank: saving is blocked otherwise) |
| `category` | `FoodCategory` | `category` |
| `food_type` | `FoodType \| null` | `food_type` |
| `barcode` | `string \| null` | `barcode` |
| `printed_expiration_date` | `string \| null` | `''` → `null` |
| `opened_date` | `string \| null` | `''` → `null` |
| `shelf_life_days` | `number \| null` | `''` (after trim) → `null`, else `Number(text)` |
| `quantity` | `number` | `quantity` |

## Response

A list of `FoodItem` (one per created item; quantity 3 gives 3 items). Each is checked with the
existing `isFoodItem` and appended to the inventory list in `App`.

## Save state (in `ReviewPage`)

`idle` → tap Save all → `saving` → success: `App` shows the inventory (page unmounts)
                                 → failure: `idle` with `saveError` message, rows unchanged
