---
id: US-3-T-1
story: US-3
sprint: 2
assignee: Jennifer
estimate_hours: 3
---

# Show a dashboard banner counting expiring and expired items

## Description
Serves US-3 (view my inventory). This task adds a summary banner above the inventory list, such as "2 items expiring soon, 1 expired". It only displays counts. The list itself, the status calculation (`backend/expiration.py`), and delete are out of scope.

## Specs
- `frontend/src/components/Banner.tsx` exports `Banner` (named export) with prop `items: Item[]`, where `Item` has the shape in CONTRACT.md.
- It renders inside the shadcn `Alert` from `@/components/ui/Alert`, so the text is in an element with `role="alert"`.
- The banner counts items whose `status` is `"expiring_soon"` and items whose `status` is `"expired"`.
- Items with status `"fresh"` or `"unknown"` are not counted.
- Text format: "N items expiring soon, M expired".
- With exactly 1 expiring item, the text reads "1 item expiring soon".
- If a count is 0, that part is left out. Example: 0 expiring and 2 expired shows "2 expired".
- If both counts are 0, it shows "Nothing expiring soon".
- With an empty `items` array, it shows "Nothing expiring soon".
- The banner does no fetching. The parent list page (`frontend/src/pages/InventoryList.tsx`, owned by Donovan) passes in the items from `GET /items`.

## Requirements
- Use the `status` values from CONTRACT.md. Do not recompute status from dates.
- Build the banner with the shadcn Alert component. The Alert component is generated into `frontend/src/components/ui/` by a separate change before this task. Do not edit existing files in `frontend/src/components/ui/`.
- Only edit `frontend/src/components/Banner.tsx` and its test file.
- No new runtime dependencies. Test tooling, if added, goes in devDependencies.

## Acceptance criteria
1. Given 2 expiring_soon and 1 expired item, the banner shows "2 items expiring soon, 1 expired".
2. Given exactly 1 expiring_soon item and no expired items, the banner shows "1 item expiring soon".
3. Given 0 expiring_soon and 2 expired items, the banner shows "2 expired".
4. Fresh and unknown items are not counted.
5. Given an empty list, or only fresh items, the banner shows "Nothing expiring soon".