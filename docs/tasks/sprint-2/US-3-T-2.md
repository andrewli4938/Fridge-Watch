---
id: US-3-T-2
story: US-3
sprint: 2
assignee: Jennifer W.
estimate_hours: 3
---

# View inventory list grouped by collapsible category modules (Fridge, Freezer, Unknown)

## Description
Serves US-3 (View saved inventory). Groups inventory items into separate, collapsible modules on the inventory home page for each category: "Fridge", "Freezer", and "Unknown". Users can expand or collapse individual category modules to focus on one specific storage area at a time. Out of scope: The Add Food form and manual item creation (`pages/AddItem.tsx`, owned by Israel under US-2-T-2), expiration status calculations (`backend/expiration.py`, owned by Andrew under US-3), backend item endpoints (`backend/main.py`, owned by Rin under US-2), and delete item action execution (`components/DeleteButton.tsx`, covered by US-2-T-1).

## Specs
- Data types:
  - `FoodItem` in `frontend/src/types/foodItem.ts` defines `category: 'fridge' | 'freezer' | 'unknown'`. `foodItem.ts` is already up to date on `main` and is not modified by this task.
  - Define category type alias in `frontend/src/components/CategorySection.tsx`: `export type FoodCategory = 'fridge' | 'freezer' | 'unknown'`.
- Categorization and fallback logic:
  - Food items are partitioned into three modules based on their `category` field:
    - `"fridge"` (case-insensitive string match) → Fridge module.
    - `"freezer"` (case-insensitive string match) → Freezer module.
    - `"unknown"` → Unknown module.
  - **Handling concurrent work with Israel (`AddItem` form)**: Because Israel is concurrently building the "add item form" (US-2-T-2) and existing items or new items may lack a category selection, any item where `category` is `null`, `undefined`, empty, or unrecognized must safely fall back into the "Unknown" module without causing errors.
  - This task does not import or modify `frontend/src/pages/AddItem.tsx`, ensuring zero merge conflicts and full compatibility whether Israel's changes merge before or after this task.
- `frontend/src/components/CategorySection.tsx`:
  - Named export `CategorySection` with props:
    - `categoryKey`: `FoodCategory`
    - `title`: string (`'Fridge'`, `'Freezer'`, or `'Unknown'`)
    - `items`: `FoodItem[]`
    - `renderItemAction?: (item: FoodItem) => ReactNode`
    - `defaultOpen?: boolean` (defaults to `true`)
  - Renders as a semantic `<section aria-labelledby={headingId}>` inside a card container (`rounded-xl border bg-card mb-6`).
  - Header displays:
    - Heading (`<h3 id={headingId}>`) with category title (`Fridge`, `Freezer`, or `Unknown`).
    - Count badge / text showing item count: `"N items"`, `"1 item"`, or `"0 items"` for that category.
    - A toggle button with accessible label, `aria-expanded={isOpen}`, `aria-controls={contentId}`, and a `ChevronDown` icon from `lucide-react` rotating when open.
  - Collapsible behavior:
    - All category modules are expanded by default (`isOpen = true`).
    - Clicking the toggle button flips the section's `isOpen` state.
    - Collapse/expand state is independent per category module (toggling Fridge does not collapse Freezer or Unknown).
    - When collapsed: the content area (`id={contentId}`) is hidden from view.
    - When expanded:
      - If `items.length === 0`: displays an empty state message (e.g., `"No food in Fridge."`, `"No food in Freezer."`, or `"No food in Unknown."`).
      - If `items.length > 0`: renders the items in a table using `InventoryRow`, forwarding `renderItemAction` to each row.
- Integration in `frontend/src/pages/InventoryList.tsx`:
  - Renders the three `CategorySection` modules in consistent order: Fridge, Freezer, Unknown.
  - Passes items partitioned by category to each `CategorySection`.
  - Forwards `renderItemAction` down to each `CategorySection` so item actions (e.g., delete) continue to function in all category sections.
  - Preserves top-level header, overall count, error states, loading states, and the expiration warning banner above the category modules.

## Requirements
- Match `docs/api-contract.md` item schema and category values (`"fridge" | "freezer" | "unknown"`).
- Safe fallback: missing, `null`, `undefined`, or unlisted category values must cleanly default to `"unknown"` without throwing runtime exceptions.
- No new runtime dependencies. Use existing React, Tailwind, and `lucide-react`.
- Accessible: collapsible trigger buttons have explicit `aria-expanded` and `aria-controls` attributes; sections use semantic heading hierarchy.
- Code style: Follow `docs/code-style.md` (named exports, TypeScript interfaces, PascalCase components, camelCase functions).
- Do not edit `frontend/src/components/ui/`, `frontend/src/types/foodItem.ts`, or `frontend/src/pages/AddItem.tsx`.
- Existing tests and functionality (row details toggle, delete button, status badges, banner) keep passing.

## Acceptance criteria
1. Given an inventory list with items having categories "fridge", "freezer", and "unknown", the items are rendered under their respective "Fridge", "Freezer", and "Unknown" category modules.
2. Given items with null, undefined, or unrecognized category values (e.g., items created before category support in the add form), the items are placed in the "Unknown" category module without errors.
3. Clicking the collapse toggle on any category module hides that category's item list, sets `aria-expanded="false"`, and reveals the list again when clicked a second time.
4. Collapsing or expanding one category module does not alter the collapse/expand state of the other category modules.
5. Given a category with no items, the module displays a count of "0 items" and an empty category notice (e.g. "No food in Freezer.") when expanded.
6. When `renderItemAction` is provided (e.g., Delete button), the action is rendered for every item inside each category module.
