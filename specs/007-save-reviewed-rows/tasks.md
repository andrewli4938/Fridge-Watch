---

description: "Task list for Save Reviewed Rows (US-7-T-2)"
---

# Tasks: Save Reviewed Rows (US-7-T-2)

**Input**: Design documents from `specs/007-save-reviewed-rows/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/save-all.md, quickstart.md. The US-7-T-1 code (`ReviewPage.tsx`, `lib/reviewRows.ts`) is already on this branch.

**Tests**: Required. Every acceptance criterion in `docs/tasks/sprint-3/US-7-T-2.md` gets at least one test named `it('US-7-T-2 ACn …')`, written first and failing before the code exists. Pure helpers also get edge-case tests.

**Acceptance criteria used below** (the task file lists them with the same numbers):

| AC | Criterion |
|---|---|
| AC1 | Every row starts at quantity 1; "+"/"−" change it by 1 within 1–99, and each button is disabled at its limit |
| AC2 | While any name is blank or only spaces, "Save all" is disabled, "Give every row a name before saving." is shown, and that row's name is marked invalid |
| AC3 | While any shelf life is invalid, "Save all" is disabled with "Fix the shelf life on every row before saving."; with every row named and valid it is enabled |
| AC4 | "Save all" sends one `POST /items/batch` with `Authorization: Bearer <token>`, one entry per row: trimmed name, category, food_type, barcode, dates (`''` → null), shelf_life_days (number or null), quantity |
| AC5 | After a successful save the inventory is shown with every returned item (including each copy from a quantity) and its calculated expiration date, next to the existing items |
| AC6 | After a failed save the review screen stays with every edit, showing "Could not save your food. Please try again." (or "Please sign in again to save your food." on 401) |
| AC7 | While saving, the button reads "Saving…" and is disabled, and a second tap sends no second request |
| AC8 | With no rows left, there is no "Save all" |

**Organization**: US1 = save all (AC4, AC5), US2 = quantity (AC1), US3 = blocked save (AC2, AC3, AC8), US4 = failed save (AC6, AC7).

## Format: `[ID] [P?] [Story] Description`

## Conventions for every task

- Same as `specs/006-review-scanned-rows/tasks.md`: named exports, `@/` imports, no new npm packages, don't edit `ScannerPage.tsx` or `components/ui/`.
- `api.test.ts` mocks `fetch` with `vi.stubGlobal('fetch', …)` and sets `VITE_API_URL` with `vi.stubEnv`, as its existing tests do.

---

## Phase 1: Setup

- [ ] T001 Add `export interface NewBatchItem { name: string; category: FoodCategory; food_type: FoodType | null; barcode: string | null; printed_expiration_date: string | null; opened_date: string | null; shelf_life_days: number | null; quantity: number }` to `frontend/src/types/foodItem.ts`

---

## Phase 2: Foundational (pure helpers)

- [ ] T002 [P] Failing tests in `frontend/src/lib/reviewRows.test.ts`: `toReviewRows` gives `quantity: 1` (AC1, update the AC2 expectation from US-7-T-1 to include it); `saveBlocker` returns `null` for named valid rows, the name message for `''` and for `'   '` (edge case), the shelf-life message for `'2.5'`, and the name message when both problems exist (AC2, AC3); `toBatchItems` trims names, turns `''` dates and shelf life into `null`, turns `'7'` into `7`, keeps quantity, drops `id` (AC4)
- [ ] T003 Implement in `frontend/src/lib/reviewRows.ts`: `quantity: number` on `ReviewRow` (start `1`), `export const MAX_QUANTITY = 99`, `hasBlankName(row)` (`row.name.trim() === ''`), `saveBlocker(rows): string | null` ("Give every row a name before saving." if any blank name, else "Fix the shelf life on every row before saving." if any invalid shelf life, else null), `toBatchItems(rows): NewBatchItem[]`

---

## Phase 3: User Story 1 - Save everything in one tap (P1) 🎯 MVP

### Tests (write first, must fail)

- [ ] T004 [P] [US1] In `frontend/src/api.test.ts`: `it('US-7-T-2 AC4 createItemsBatch posts the items with the token and returns the created items')` (checks URL `…/items/batch`, method, headers, JSON body, result)
- [ ] T005 [P] [US1] In `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-2 AC4 Save all calls onSave once with every row as a batch item')` (two rows, one with spaces around the name, a date, shelf life `7`, quantity 2). Pass `onSave={vi.fn()}` to existing US-7-T-1 renders
- [ ] T006 [P] [US1] In `frontend/src/App.test.tsx`: `it('US-7-T-2 AC5 saving returns to the inventory with the new items and their dates')` (scanner stub → Review → Save all; fetch replies 201 with two items, one with `effective_expiration_date` `2026-12-01`; inventory shows both next to Milk/Soup/Peas, and the date). Also `it('US-7-T-2 AC4 App sends the batch with the sign-in token')`

### Implementation

- [ ] T007 [US1] Add `createItemsBatch(items: NewBatchItem[], { token }: CreateItemOptions = {}): Promise<FoodItem[]>` to `frontend/src/api.ts`: `POST ${baseUrl}/items/batch`, JSON body, bearer header when a token is given; 401 → throw "Please sign in again to save your food."; any other failure (non-OK, network error, body not an array of `isFoodItem`, missing `VITE_API_URL`) → throw "Could not save your food. Please try again."
- [ ] T008 [US1] In `frontend/src/pages/ReviewPage.tsx`: add `onSave: (items: NewBatchItem[]) => Promise<void>` to the props; a "Save all" button below the table that calls `onSave(toBatchItems(reviewRows))`
- [ ] T009 [US1] In `frontend/src/App.tsx`: pass `onSave={async (batch) => { const created = await createItemsBatch(batch, { token: token ?? undefined }); setItems((current) => [...current, ...created]); setScreen('inventory') }}` to `ReviewPage`

---

## Phase 4: User Story 2 - Quantity stepper (P1)

- [ ] T010 [P] [US2] Failing test in `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-2 AC1 quantity starts at 1 and steps within 1 to 99')` (− disabled at 1; + to 2; − back to 1; clicking + 98 times reaches 99 and disables +; other rows stay at 1)
- [ ] T011 [US2] In `frontend/src/pages/ReviewPage.tsx`: a "Qty" column with "−" (`Decrease quantity for row n`), the number (`aria-label="Quantity for row n"`), "+" (`Increase quantity for row n`); disabled at 1 and `MAX_QUANTITY`; uses `updateRow`

---

## Phase 5: User Story 3 - Blocked until every row is ready (P1)

- [ ] T012 [P] [US3] Failing tests in `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-2 AC2 blocks saving while a name is blank and marks that row')` (blank row → disabled + message + `aria-invalid` on its name; `'   '` still blocked; typing a name enables it), `it('US-7-T-2 AC3 blocks saving while a shelf life is invalid')`, `it('US-7-T-2 AC8 hides Save all when no rows are left')`
- [ ] T013 [US3] In `frontend/src/pages/ReviewPage.tsx`: compute `const blocker = saveBlocker(reviewRows)`; disable "Save all" when it is not null and show it above the button; give a blank-name row's Name input `aria-invalid` while names are blocking; render the save area only when rows remain

---

## Phase 6: User Story 4 - A failed save keeps my work (P2)

- [ ] T014 [P] [US4] Failing tests in `frontend/src/api.test.ts`: `it('US-7-T-2 AC6 createItemsBatch explains a 401 and other failures')` (401, 500, network rejection, non-array body)
- [ ] T015 [P] [US4] Failing tests in `frontend/src/pages/ReviewPage.test.tsx`: `it('US-7-T-2 AC6 a failed save keeps every edit and shows the error')` (onSave rejects with an Error; message shown in `role="alert"`; names, dates and quantity unchanged; Save all enabled again), `it('US-7-T-2 AC7 disables Save all while saving so it is sent once')` (pending promise; button text "Saving…", disabled; second click → onSave called once)
- [ ] T016 [US4] In `frontend/src/pages/ReviewPage.tsx`: `isSaving` and `saveError` state; `handleSave` sets `isSaving`, clears the error, awaits `onSave`, on error shows `error.message` (fallback "Could not save your food. Please try again."), always clears `isSaving` afterwards if still mounted

---

## Phase 7: Polish

- [ ] T017 Run `cd frontend && npm run test && npm run lint && npm run typecheck && npm run build`
- [ ] T018 Manual browser check per `specs/007-save-reviewed-rows/quickstart.md`

---

## Dependencies & Execution Order

- T001 → T002 → T003 → stories. US1 (T004–T009) first: it adds `onSave`, which every later `ReviewPage` test renders with.
- US2, US3, US4 all edit `ReviewPage.tsx`: do them in order. Tests before implementation in each.
- T017–T018 last.

## Parallel Opportunities

- T004, T005, T006 (three different test files).
- T014 and T015 (different files).

## Implementation Strategy

MVP = Phases 1–3 (save works). Then quantity, blocking and failure handling, then polish. Open the PR with `Closes #89` and merge it only after #93 (US-7-T-1).
