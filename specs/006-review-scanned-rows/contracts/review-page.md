# UI Contract: Review screen (US-7-T-1)

No HTTP endpoint changes. This is the interface between the scanner (US-9), the review screen
(this task) and the next review tasks (US-7-T-2, US-7-T-3).

## Handoff from the scanner

`ScannerPage` calls `onReview(rows: HandoffRow[])` when Review is tapped with at least one row
(already on `main`, US-9-T-5). `App` stores those rows and shows the review screen.

## `ReviewPage` props

```ts
export interface ReviewPageProps {
  rows: HandoffRow[]   // what the scanner handed off; read once when the page mounts
  onBack: () => void   // leave the review screen (back to the inventory)
}
```

US-7-T-2 will add an `onSave`-style prop; US-7-T-3 will add selection. Neither is part of this task.

## What the screen shows

- Heading "Review scanned food" and a "Back to inventory" button.
- A table with columns Name, Location, Food type, Printed date, Opened date, Shelf life (days), and a Remove button per row.
- Each input is labelled for screen readers as `<Field> for row <n>` (for example "Name for row 1"), so tests and assistive tech can tell rows apart.
- Undated rows carry the text "No date" and come first.
- With no rows left: "Nothing to review." and the back button.

## App navigation

| From | Control | To |
|---|---|---|
| Inventory | "Scan food" (header) | Scanner |
| Scanner | "Back to inventory" | Inventory |
| Scanner | Review (with rows) | Review screen with those rows |
| Review screen | "Back to inventory" | Inventory (review rows discarded) |
