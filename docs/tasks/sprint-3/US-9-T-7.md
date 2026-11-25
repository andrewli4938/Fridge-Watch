---
id: US-9-T-7
story: US-9
sprint: 3
assignee: Donovan Thomas
estimate_hours: 4
---

# Connect Add food to manual entry and barcode scanning

## Description
Serves US-9 (Scan multiple products), tracked by issue #78. Offer Enter manually or Scan barcode from Add food, connect the existing scanner, and extend manual entry with the contract food types. Out of scope: scanner decoding, product lookup, review-screen implementation, batch submission, authentication implementation, and backend changes.

## Specs
- Clicking Add food in the inventory opens a choice with Enter manually, Scan barcode, and Cancel actions. Choosing an entry method closes the choice.
- Enter manually opens the existing AddFoodDialog. Preserve the name, printed expiration date, opened date, shelf-life inputs, and storage-location selector. Storage defaults to Unknown and allows Fridge, Freezer, or Unknown.
- Add an optional Food type selector with an unspecified value and exactly the contract values: dairy, eggs, meat, seafood, produce, leftovers, bread, drinks, other. Submit the selected value as food_type, or null when unspecified; manual entries have barcode null.
- Connected manual entry continues through createItem and POST /items using VITE_API_URL. Keep the existing optional bearer-token support; authentication integration remains a separate task. On 401, preserve main's authentication behavior: clear the session and form and return to login with a sign-in notice.
- After successful manual creation, append the returned item to inventory and display the backend's effective_expiration_date and status. A null effective date displays No date. Do not calculate expiration dates in the frontend.
- Preserve entered values and show an accessible error on non-401 creation failures; prevent repeat submissions while pending and allow retry afterward.
- Scan barcode opens App's existing authenticated ScannerPage and review flow. Provide Back to inventory; returning unmounts the scanner so its existing camera cleanup runs, preserves inventory, and starts a fresh scan session on reopening. Preserve the scanner's existing review handoff behavior.
- Preview mode keeps its existing local manual-entry behavior and allows opening the existing scanner; do not fabricate product lookup results or backend expiration calculations.
- Implementation files: frontend/src/pages/InventoryList.tsx, frontend/src/components/AddFoodDialog.tsx, frontend/src/components/AddFoodChoiceDialog.tsx (new), frontend/src/types/foodItem.ts. Update frontend/src/App.tsx or frontend/src/api.ts only if needed to preserve the existing creation flow. Update README.md with entry instructions.
- Automated test files: frontend/src/App.test.tsx, frontend/src/pages/InventoryList.test.tsx (new if absent), frontend/src/components/AddFoodDialog.test.tsx (new if absent). Mock camera/product services as needed while exercising navigation to the actual scanner component.
- Also update frontend/src/components/InventoryRow.tsx to use the contract's No date label for a missing effective date; current main still displays Not set.

## Requirements
- Match docs/api-contract.md; no endpoint, database, or contract changes.
- No new dependencies or changes to generated frontend/src/components/ui/ files.
- Preserve existing inventory grouping, deletion, mark-as-opened actions, warnings, and scanner behavior.
- Existing tests keep passing. Run frontend tests, lint, typecheck, and build; manually check the choice, manual form, scanner navigation, and return path at desktop and phone widths.
- Every acceptance criterion gets an automated test whose name starts with US-9-T-7 and fails without the relevant implementation. Cover empty/whitespace names and optional food type as edge cases.
- Before implementation, create task/US-9-T-7 from up-to-date main, commit this task file alone, tag US-9-T-7-base, and push the branch and tag as required by docs/workflow.md. Link the task file from issue #78. Do not amend, squash, rebase, or force-push the task branch.

## Acceptance criteria
1. Add food opens an entry-method choice; Cancel returns to inventory without opening the scanner or creating an item.
2. Enter manually opens the existing form with Unknown as the default storage location and all three contract storage choices; canceling creates no item.
3. The manual form offers exactly the allowed food types plus an unspecified option, and POST /items receives the selected food_type or null, barcode null, and the entered fields. Blank or whitespace-only names cannot submit.
4. Successful manual creation displays the returned effective expiration date and status in inventory, including No date for a null date, without replacing existing inventory items.
5. Failed creation retains the form values and displays an accessible error, except that 401 clears the session and form and returns to login with a sign-in notice; pending submission prevents duplicates and retry can succeed.
6. Scan barcode opens the existing scanner and its manual-barcode fallback. Back to inventory restores the inventory and unmounts the scanner; reopening starts a fresh session.
