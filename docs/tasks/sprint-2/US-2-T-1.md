---
id: US-2-T-1
story: US-2
sprint: 2
assignee: Jennifer
estimate_hours: 3
---

# Delete a food item from the inventory list

## Description
Serves US-2 (track my food items). This task adds a delete button to each inventory row that removes the item through the API and removes it from the visible list. Adding items, the list page layout, and the banner are out of scope.

## Specs
- `frontend/src/components/DeleteButton.tsx` exports `DeleteButton` (named export) with props `itemId: number` and `onDeleted: (itemId: number) => void`.
- It renders the shadcn `Button` from `@/components/ui/Button` with the accessible name "Delete".
- Clicking it sends a `DELETE` request to `{VITE_API_URL}/items/{itemId}`.
- On a success response (any 2xx status), it calls `onDeleted(itemId)` exactly once.
- On any non-2xx response (for example 404) or any network failure, it does not call `onDeleted`, and it shows the text "Could not delete item. Try again." in an element with `role="alert"`.
- While the request is in flight, the button is disabled, so a double click sends only one request.
- The parent list page (`frontend/src/pages/InventoryList.tsx`, owned by Donovan) renders one `DeleteButton` per item and removes the item from its state in `onDeleted`.

## Requirements
- Use the endpoint and item shape in CONTRACT.md. Do not change the API.
- Read the API base URL from `import.meta.env.VITE_API_URL` (see `frontend/.env.example`). Do not hardcode it.
- Build the button with the existing shadcn Button. Do not edit files in `frontend/src/components/ui/`.
- Only edit `frontend/src/components/DeleteButton.tsx` and its test file.
- No new runtime dependencies. Test tooling, if added, goes in devDependencies.
- Use `fetch`, not a new HTTP library.

## Acceptance criteria
1. Clicking Delete sends one `DELETE` request to a URL ending in `/items/{itemId}` for the correct id.
2. After a success (2xx) response, `onDeleted` is called once with that id.
3. After a non-2xx response (for example 404), `onDeleted` is not called and "Could not delete item. Try again." is shown.
4. After a network error, `onDeleted` is not called and the same message is shown.
5. The button is disabled while the request is pending, and a double click sends only one request.