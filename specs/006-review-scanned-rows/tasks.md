---

description: "Task list for Review Scanned Rows (US-7-T-1)"
---

# Tasks: Review Scanned Rows (US-7-T-1)

**Input**: Design documents from `specs/006-review-scanned-rows/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/review-page.md, quickstart.md

**Tests**: Required. The constitution and `docs/tasks/sprint-3/US-7-T-1.md` need at least one test per acceptance criterion, named with the task ID, written first and failing before the code exists: `it('US-7-T-1 ACn …')`. Pure functions also get an edge-case test.

**Acceptance criteria used below** (the task file lists them with the same numbers):

| AC | Criterion |
|---|---|
| AC1 | On the inventory, "Scan food" opens the scanner, and the scanner's "Back to inventory" returns to the inventory |
| AC2 | Tapping Review with scanned rows opens the review screen with one row per scanned row, showing its scanned name, location and food type, and blank printed date, opened date and shelf life |
| AC3 | A row whose product was not found shows an empty name and food type "None" |
| AC4 | Each of the six fields can be edited on any row, and editing one row leaves the others unchanged |
| AC5 | Location offers only fridge, freezer, unknown; food type offers only the contract's nine food types plus "None" |
| AC6 | A shelf life that is not a whole number of at least 1 (for example `0`, `2.5`, `abc`) is marked invalid with "Enter whole days (1 or more)."; blank and `5` are valid |
| AC7 | Remove deletes only that row; removing the last row shows "Nothing to review." with a way back |
| AC8 | A row with no printed date and no opened date shows "No date", even when it has a shelf life |
| AC9 | Undated rows are listed before dated rows, keeping scan order in each group; entering a date moves a row down and clearing it moves it back up |
| AC10 | "Back to inventory" on the review screen returns to the inventory without saving anything |

**Organization**: US1 = open the review screen (AC1–AC3, AC10), US2 = edit and remove (AC4–AC7), US3 = no-date flag and order (AC8, AC9). All of it is graded task US-7-T-1.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1, US2, US3 from spec.md
- Paths are from the repo root: `frontend/src/`

## Conventions for every task

- TypeScript: camelCase functions, PascalCase components/types, named exports, `@/` imports, no new npm packages (`docs/code-style.md`).
- Tests use Vitest + `@testing-library/react` (`render`, `screen`, `fireEvent`, `within`), like `frontend/src/pages/ScannerPage.test.tsx`.
- Do not edit `frontend/src/pages/ScannerPage.tsx` (US-9, Rin) or `frontend/src/components/ui/`.
- Each input is labelled `<Field> for row <n>` (n counts from 1 in display order), per `contracts/review-page.md`.

---

## Phase 1: Setup

**Purpose**: Shared values from the contract

- [ ] T001 Add `export const FOOD_TYPES = ['dairy', 'eggs', 'meat', 'seafood', 'produce', 'leftovers', 'bread', 'drinks', 'other'] as const` and `export type FoodType = (typeof FOOD_TYPES)[number]` to `frontend/src/types/foodItem.ts` (values copied from `docs/api-contract.md`)

---

## Phase 2: Foundational (pure review-row logic)

**Purpose**: The helpers every story uses. Tests first (they must fail before T004).

- [ ] T002 [P] Write failing tests in `frontend/src/lib/reviewRows.test.ts` for `toReviewRows`: maps each `HandoffRow` to a `ReviewRow` with id `review-<index>`, same `barcode`, `name`, `category`, `food_type` and `printed_expiration_date: ''`, `opened_date: ''`, `shelf_life_input: ''` (AC2); a `food_type` that is not in `FOOD_TYPES` (for example `'snacks'`) becomes `null` (edge case, AC3); an empty list gives an empty list
- [ ] T003 [P] Write failing tests in `frontend/src/lib/reviewRows.test.ts` for `isValidShelfLife`: `''`, `'  '`, `'5'`, `'14'` → true; `'0'`, `'2.5'`, `'-3'`, `'abc'`, `'5 days'` → false (AC6, edge cases)
- [ ] T004 Implement in `frontend/src/lib/reviewRows.ts`: `export interface ReviewRow { id: string; barcode: string | null; name: string; category: FoodCategory; food_type: FoodType | null; printed_expiration_date: string; opened_date: string; shelf_life_input: string }` (dates are `''` or `YYYY-MM-DD`), `toReviewRows(rows: HandoffRow[]): ReviewRow[]` and `isValidShelfLife(text: string): boolean` (valid when blank after trim, or `/^\d+$/` with value ≥ 1). Import `HandoffRow` as a type from `@/pages/ScannerPage`

**Checkpoint**: `npx vitest run src/lib/reviewRows.test.ts` passes.

---

## Phase 3: User Story 1 - See everything I scanned on one review screen (Priority: P1) 🎯 MVP

**Goal**: From the inventory, open the scanner; Review opens a table of the scanned rows; Back returns.

**Independent Test**: Render `ReviewPage` with two handoff rows → two table rows with the scanned values and blank dates. In `App`, Scan food → scanner → back.

### Tests for User Story 1 (write first, must fail)

- [ ] T005 [P] [US1] In `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-1 AC2 shows one row per scanned row with its scanned values and blank dates')` (two rows: Greek Yogurt/fridge/dairy, Peas/freezer/null; check "Name for row 1" value, "Location for row 1", "Food type for row 1", both date inputs and shelf life are empty, and the table has 2 body rows)
- [ ] T006 [P] [US1] In `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-1 AC3 shows an unfound product with an empty name and food type None')`
- [ ] T007 [P] [US1] In `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-1 AC10 Back to inventory calls onBack')`
- [ ] T008 [P] [US1] In `frontend/src/App.test.tsx`, new `describe('scan and review navigation')` with `vi.mock('@/pages/ScannerPage')` replaced by a stub that renders a "Review" button calling `onReview([{ barcode: '123', name: 'Milk', category: 'fridge', food_type: 'dairy' }])` and nothing else: `it('US-7-T-1 AC1 Scan food opens the scanner and Back to inventory returns')`, `it('US-7-T-1 AC2 Review on the scanner opens the review screen with the scanned rows')`, `it('US-7-T-1 AC10 leaving the review screen returns to the inventory without saving')` (assert no `POST` was sent to `fetch`). Sign in with the existing `signIn()` helper and mocked `fetch`

### Implementation for User Story 1

- [ ] T009 [US1] Create `frontend/src/pages/ReviewPage.tsx`: `export interface ReviewPageProps { rows: HandoffRow[]; onBack: () => void }`; state `useState(() => toReviewRows(rows))`; heading "Review scanned food"; "Back to inventory" button; a `<table>` in an `overflow-x-auto` wrapper with columns Name, Location, Food type, Printed date, Opened date, Shelf life (days); each cell an input or select labelled `<Field> for row <n>`; a generic `updateRow(id, changes: Partial<ReviewRow>)` helper that maps over the rows
- [ ] T010 [US1] Edit `frontend/src/App.tsx`: add `const [screen, setScreen] = useState<'inventory' | 'scanner' | 'review'>('inventory')` and `const [reviewRows, setReviewRows] = useState<HandoffRow[]>([])`; a "Scan food" button in the header next to `LogoutButton`; when `screen === 'scanner'` render a "Back to inventory" button above `<ScannerPage onReview={(rows) => { setReviewRows(rows); setScreen('review') }} />`; when `screen === 'review'` render `<ReviewPage rows={reviewRows} onBack={() => setScreen('inventory')} />`; logging out resets `screen` to `'inventory'`

**Checkpoint**: T005–T008 pass; the app can go inventory → scanner → review → inventory.

---

## Phase 4: User Story 2 - Fix or remove any row before saving (Priority: P1)

**Goal**: Every field editable, allowed values only, shelf life checked, per-row remove.

**Independent Test**: Render `ReviewPage` with three rows, edit, remove; only the targeted rows change.

### Tests for User Story 2 (write first, must fail)

- [ ] T011 [P] [US2] In `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-1 AC4 edits each field on one row and leaves the other rows unchanged')` (change all six fields on row 2 of 3, check row 2's values and that rows 1 and 3 are unchanged)
- [ ] T012 [P] [US2] In `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-1 AC5 location and food type offer only the allowed values')` (option values of "Location for row 1" equal `['fridge', 'freezer', 'unknown']`; "Food type for row 1" equals `['', ...FOOD_TYPES]` with the first labelled "None")
- [ ] T013 [P] [US2] In `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-1 AC6 marks a shelf life that is not whole days of at least 1 as invalid')` (`2.5` → `aria-invalid="true"` and the text "Enter whole days (1 or more)."; then `5` → `aria-invalid="false"` and no message)
- [ ] T014 [P] [US2] In `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-1 AC7 Remove deletes only that row')` and `it('US-7-T-1 AC7 removing the last row shows Nothing to review with a way back')`

### Implementation for User Story 2

- [ ] T015 [US2] In `frontend/src/pages/ReviewPage.tsx`: Location `<select>` with options fridge, freezer, unknown; Food type `<select>` with a "None" option (value `''`, stored as `null`) then `FOOD_TYPES`; Shelf life `<input inputMode="numeric">` storing raw text in `shelf_life_input`, with `aria-invalid={!isValidShelfLife(...)}` and an "Enter whole days (1 or more)." message linked by `aria-describedby` when invalid
- [ ] T016 [US2] In `frontend/src/pages/ReviewPage.tsx`: a "Remove" button per row (accessible name `Remove row <n>`) that filters that row out by `id`; when no rows remain, show "Nothing to review." instead of the table (the Back button stays)

**Checkpoint**: T011–T014 pass.

---

## Phase 5: User Story 3 - Rows with no date stand out first (Priority: P2)

**Goal**: "No date" flag and undated-first order that updates live.

**Independent Test**: Three rows; give row 2 a printed date; it moves last and loses its flag.

### Tests for User Story 3 (write first, must fail)

- [ ] T017 [P] [US3] In `frontend/src/lib/reviewRows.test.ts`: `hasNoDate` is true with both dates `''`, true with only `shelf_life_input: '5'` (edge case, AC8), false with only a printed date, false with only an opened date; `orderForReview` puts undated rows before dated ones keeping original order in each group (AC9), returns the same order when all are undated, and returns `[]` for `[]` (edge case)
- [ ] T018 [P] [US3] In `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-1 AC8 flags rows with no printed or opened date as No date')` (every scanned row starts flagged; entering only a shelf life keeps the flag)
- [ ] T019 [P] [US3] In `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-1 AC9 lists undated rows first and moves a row when its date changes')` (rows A, B, C; set a printed date on B → order A, C, B and B has no flag; clear it → order A, B, C)

### Implementation for User Story 3

- [ ] T020 [US3] In `frontend/src/lib/reviewRows.ts`: `hasNoDate(row: ReviewRow): boolean` (`printed_expiration_date === '' && opened_date === ''`) and `orderForReview(rows: ReviewRow[]): ReviewRow[]` (`[...rows.filter(hasNoDate), ...rows.filter((row) => !hasNoDate(row))]`)
- [ ] T021 [US3] In `frontend/src/pages/ReviewPage.tsx`: render `orderForReview(rows)` instead of `rows`, and show a "No date" badge in the Name cell of every row where `hasNoDate(row)`

**Checkpoint**: T017–T019 pass; all US-7-T-1 tests pass.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T022 Run `cd frontend && npm run test && npm run lint && npm run typecheck && npm run build`; fix anything this task broke
- [ ] T023 Manual browser check per `specs/006-review-scanned-rows/quickstart.md` (including 375 px width)

---

## Dependencies & Execution Order

- T001 → T002/T003 → T004 → all stories.
- US1 (T005–T010) before US2 and US3, because both add to `ReviewPage.tsx` created in T009.
- US2 (T011–T016) and US3 (T017–T021) both edit `ReviewPage.tsx`; do them one after the other (US2 then US3).
- Within each story: tests first (must fail), then implementation.
- T022–T023 last.

## Parallel Opportunities

- T002 and T003 (same file, independent `describe` blocks; write together).
- T005–T008: `ReviewPage.test.tsx` and `App.test.tsx` are different files.
- T011–T014, and T017–T019, are independent test cases written together before their implementation.

```text
# US1 tests together:
T005–T007 in frontend/src/pages/ReviewPage.test.tsx
T008      in frontend/src/App.test.tsx
```

## Implementation Strategy

1. **MVP**: Phases 1–3. The scanner hands off to a review table with the scanned values, and Back works.
2. **Increment 2**: Phase 4. Editing, validation and remove.
3. **Increment 3**: Phase 5. "No date" flag and undated-first order.
4. Run Phase 6, then open the PR (`Closes #88`).

US-7-T-2 (Save all via `POST /items/batch`) and US-7-T-3 (bulk actions on selected rows) build on `ReviewPage.tsx` and `ReviewRow` from this task.
