> **Legacy task spec.** Written before the team adopted Spec Kit, in the old `docs/tasks/` format, and already implemented (PR #15). Kept for reference. New features use `/speckit-specify`, which generates `spec.md`, `plan.md`, and `tasks.md` from the Spec Kit templates.

# US-2-T-1: Delete a food item from the inventory list (story US-2, sprint 2, assignee Jennifer, 3h)

Description: Serves US-2. Adds a delete button to each inventory row that removes the item through the API and removes it from the visible list. Adding items, the list page layout, and the banner are out of scope.

Specs

frontend/src/components/DeleteButton.tsx exports DeleteButton (named export) with props itemId: number and onDeleted: (itemId: number) => void.
It renders the shadcn Button with accessible name “Delete” (an icon with aria-label="Delete" is fine, to fit the narrow actions column).
Clicking sends DELETE {VITE_API_URL}/items/{itemId} with no auth token and no body.
On any 2xx response, it calls onDeleted(itemId) exactly once.
On any non-2xx response, network failure, or missing VITE_API_URL, it does not call onDeleted and shows “Could not delete item. Try again.” in an element with role="alert".
While the request is in flight, the button is disabled, so a double click sends only one request.
App.tsx passes renderItemAction to InventoryList, rendering one DeleteButton per item (not in preview mode) and removing the item from its items state in onDeleted. InventoryList.tsx and InventoryRow.tsx are not modified.

Requirements

Use the endpoint and item shape in docs/api-contract.md. Do not change the API.
Read the base URL from import.meta.env.VITE_API_URL, trimming trailing slashes like fetchItems. Do not hardcode it.
Do not edit frontend/src/components/ui/.
Only edit DeleteButton.tsx and the renderItemAction wiring in App.tsx (after the owner agrees).
No new dependencies. Use fetch.
Follow docs/code-style.md: named exports, camelCase, PascalCase components.

Acceptance criteria (verified manually against the running backend, per the constitution)

Clicking Delete sends one DELETE request to /items/{id} for the correct id (check the browser’s Network tab).
After a 2xx response, the item disappears from the list.
After a non-2xx response (for example, delete the same item twice so the second gets a 404), the item stays and “Could not delete item. Try again.” is shown.
With the backend stopped (network error), the item stays and the same message is shown.
The button is disabled while the request is pending, and a double click sends only one request (the Network tab shows one request, and throttling to “Slow 3G” makes this easy to see).