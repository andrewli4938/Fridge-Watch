---

description: "Task list for Bulk Edit Selected Rows (US-7-T-3)"
---

# Tasks: Bulk Edit Selected Rows (US-7-T-3)

**Input**: Design documents from `specs/008-bulk-edit-rows/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/bulk-bar.md, quickstart.md. US-7-T-1 and US-7-T-2 code is already on this branch.

**Tests**: Required. Every acceptance criterion in `docs/tasks/sprint-3/US-7-T-3.md` gets at least one `it('US-7-T-3 ACn …')` test, written first and failing. The pure helper also gets edge-case tests.

**Acceptance criteria used below**:

| AC | Criterion |
|---|---|
| AC1 | With nothing selected there is no bulk-action bar; ticking rows shows it with "<n> selected" |
| AC2 | "Select all" selects every row and unticking it clears them; "Clear selection" clears and hides the bar |
| AC3 | "Apply location" sets the chosen location on every selected row and no other |
| AC4 | "Apply food type" sets the chosen food type, or none for "None", on every selected row and no other |
| AC5 | "Apply opened date" sets the date on every selected row and no other; those rows lose "No date", move into the dated group, and stay selected |
| AC6 | Each Apply is disabled until its field has a value |
| AC7 | Removing a selected row lowers the count, and the bar disappears at 0 |
| AC8 | Values applied in bulk are what "Save all" sends |

**Organization**: US1 = selection (AC1, AC2, AC7), US2 = bulk apply (AC3–AC6, AC8).

## Format: `[ID] [P?] [Story] Description`

## Conventions for every task

Same as `specs/006-review-scanned-rows/tasks.md`. Bar labels follow `contracts/bulk-bar.md`.

---

## Phase 1: Foundational (pure helper)

- [ ] T001 Failing tests in `frontend/src/lib/reviewRows.test.ts` for `applyToSelected`: changes only rows whose id is in the set (AC3); applies `food_type: null` (AC4); applies `opened_date` (AC5); returns rows unchanged for an empty set and an empty list (edge cases); unselected rows are the same objects
- [ ] T002 Implement in `frontend/src/lib/reviewRows.ts`: `export type BulkChanges = Partial<Pick<ReviewRow, 'category' | 'food_type' | 'opened_date'>>` and `applyToSelected(rows, selectedIds: Set<string>, changes: BulkChanges): ReviewRow[]`

---

## Phase 2: User Story 1 - Select rows (P1) 🎯 MVP

- [ ] T003 [P] [US1] Failing tests in `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-3 AC1 shows the bulk bar with the count only while rows are selected')`, `it('US-7-T-3 AC2 Select all and Clear selection')`, `it('US-7-T-3 AC7 removing a selected row lowers the count')`
- [ ] T004 [US1] Create `frontend/src/components/BulkActionBar.tsx` with props `selectedCount`, `onApply`, `onClear`; renders "<n> selected" and a "Clear selection" button (fields come in T007)
- [ ] T005 [US1] In `frontend/src/pages/ReviewPage.tsx`: `selectedIds` state; first column with a "Select all" header checkbox (checked when every row is selected) and "Select row <n>" checkboxes; `toggleRow(id)`, `toggleAll()`; `removeRow` also drops the id; render `<BulkActionBar>` above the table when `selectedIds.size > 0`

---

## Phase 3: User Story 2 - Apply a value to every selected row (P1)

- [ ] T006 [P] [US2] Failing tests in `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-3 AC3 applies a location to the selected rows only')`, `it('US-7-T-3 AC4 applies a food type, including None, to the selected rows only')`, `it('US-7-T-3 AC5 applies an opened date, clears No date, and keeps the rows selected')`, `it('US-7-T-3 AC6 each Apply is disabled until its field has a value')`, `it('US-7-T-3 AC8 Save all sends the bulk-applied values')`
- [ ] T007 [US2] In `frontend/src/components/BulkActionBar.tsx`: "Set location" select (`''` "Choose…", fridge, freezer, unknown) + "Apply location"; "Set food type" select (`''` "Choose…", `none` "None", `FOOD_TYPES`) + "Apply food type" (`none` → `null`); "Set opened date" date input + "Apply opened date"; each Apply disabled while its value is `''`; values kept after Apply
- [ ] T008 [US2] In `frontend/src/pages/ReviewPage.tsx`: `onApply={(changes) => setReviewRows((current) => applyToSelected(current, selectedIds, changes))}`

---

## Phase 4: Polish

- [ ] T009 Run `cd frontend && npm run test && npm run lint && npm run typecheck && npm run build`
- [ ] T010 Manual browser check per `specs/008-bulk-edit-rows/quickstart.md`

---

## Dependencies & Execution Order

T001 → T002 → US1 (T003 → T004 → T005) → US2 (T006 → T007 → T008) → T009 → T010. `ReviewPage.tsx` is touched in T005 and T008, so they run in order.

## Parallel Opportunities

T003's and T006's test cases can be written together. `BulkActionBar.tsx` (T004/T007) and `ReviewPage.tsx` (T005/T008) are different files.

## Implementation Strategy

MVP = selection (Phases 1–2), then bulk apply, then polish. Open the PR with `Closes #90`. Merge it after #93 (US-7-T-1) and the US-7-T-2 PR.
