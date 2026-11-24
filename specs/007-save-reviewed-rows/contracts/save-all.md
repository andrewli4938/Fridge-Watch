# UI and API Contract: Save all (US-7-T-2)

## Request (unchanged contract)

`POST /items/batch` with `Authorization: Bearer <token>` and `Content-Type: application/json`.

```json
[
  { "name": "Greek Yogurt", "category": "fridge", "food_type": "dairy", "barcode": "111",
    "printed_expiration_date": "2026-12-01", "opened_date": null, "shelf_life_days": null, "quantity": 3 }
]
```

`201` → list of Item (see `docs/api-contract.md`). `401` → sign-in expired. Anything else → failure.

## `createItemsBatch` (`frontend/src/api.ts`)

```ts
export async function createItemsBatch(items: NewBatchItem[], options?: { token?: string }): Promise<FoodItem[]>
```

| Outcome | Result |
|---|---|
| 2xx with a list of valid items | resolves to that list |
| 401 | throws "Please sign in again to save your food." |
| other status, network error, bad body, no `VITE_API_URL` | throws "Could not save your food. Please try again." |

## `ReviewPage` props (extended)

```ts
export interface ReviewPageProps {
  rows: HandoffRow[]
  onBack: () => void
  onSave: (items: NewBatchItem[]) => Promise<void>   // new; rejects with a user-readable Error on failure
}
```

## What the screen shows (added)

- A "Qty" column: "−", the number, "+" (labels `Decrease quantity for row n`, `Increase quantity for row n`; the number has `aria-label="Quantity for row n"`).
- Below the table: the blocker message (if any), the save error (if any, `role="alert"`), and a "Save all" button ("Saving…" while saving).
