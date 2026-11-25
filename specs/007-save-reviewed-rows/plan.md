# Implementation Plan: Save Reviewed Rows (US-7-T-2)

**Branch**: `task/US-7-T-2` | **Date**: 2026-11-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/007-save-reviewed-rows/spec.md` (issue #89)

## Summary

Frontend only. The backend's `POST /items/batch` (US-9-T-1) already matches the contract.
`ReviewRow` gains `quantity` (1–99), and `ReviewPage` gains a quantity stepper per row plus a "Save all" button. Saving stays blocked while any row has a blank name or an invalid shelf life.
Pure helpers in `lib/reviewRows.ts` work out why saving is blocked (`saveBlocker`) and turn rows into the request body (`toBatchItems`). A new `createItemsBatch()` in `api.ts` sends the request with the token. `App` passes an `onSave` that calls it, appends the returned items, and shows the inventory. `ReviewPage` catches a thrown error and shows it without losing edits.

## Technical Context

**Language/Version**: TypeScript + React 19 (frontend)

**Primary Dependencies**: Existing only. No new packages.

**Storage**: None on the frontend; the server creates the items (`food_items`, unchanged).

**Testing**: Vitest + Testing Library (`*.test.ts`, `*.test.tsx`)

**Target Platform**: Web (desktop and phone browsers)

**Project Type**: Web application; this task touches `frontend/` only

**Performance Goals**: One request per save, whatever the row count

**Constraints**: Request body matches `POST /items/batch` in `docs/api-contract.md`; token sent as `Authorization: Bearer`; no new dependency; `ScannerPage.tsx` and `components/ui/` untouched

**Scale/Scope**: Extend `reviewRows.ts`, `ReviewPage.tsx` and `App.tsx`; add one API function and one type

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Learning-first | Three small pure helpers, one API function modelled on `createItem`, small page changes | Pass |
| II. Consistency | Named exports, camelCase functions, contract field names in snake_case, error messages in the same style as `createItem` | Pass |
| III. Test before merge | Each acceptance criterion gets a `US-7-T-2 ACn` test; pure helpers get edge-case tests; API function tested with mocked `fetch`; manual check in quickstart | Pass |
| IV. Review before merge | One PR from `task/US-7-T-2`, `Closes #89`, merged after #93 (US-7-T-1) | Pass |
| V. Contract-driven | Uses `POST /items/batch` and its fields exactly; contract unchanged | Pass |
| VI. Issue/spec first | Issue #89; task file `docs/tasks/sprint-3/US-7-T-2.md` is the first commit on `task/US-7-T-2` after US-7-T-1's commits, tagged `US-7-T-2-base` | Pass |
| Quality 3: error handling | 401 and other failures show readable messages; edits kept | Pass |
| Stop rule: schema change | None | Pass |

**Post-design re-check**: Pass.

## Project Structure

### Documentation (this feature)

```text
specs/007-save-reviewed-rows/
├── plan.md, research.md, data-model.md, quickstart.md
├── contracts/save-all.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
frontend/src/
├── types/foodItem.ts          # + NewBatchItem
├── lib/reviewRows.ts          # + quantity, MAX_QUANTITY, hasBlankName, saveBlocker, toBatchItems
├── lib/reviewRows.test.ts     # + tests
├── api.ts                     # + createItemsBatch()
├── api.test.ts                # + tests
├── pages/ReviewPage.tsx       # + quantity stepper, Save all, saving/error state, onSave prop
├── pages/ReviewPage.test.tsx  # + tests
├── App.tsx                    # + onSave: createItemsBatch → append items → inventory
└── App.test.tsx               # + end-to-end save test
```

**Structure Decision**: Same layout as US-7-T-1. The API call lives in `api.ts` next to `createItem`, and the page only gets an `onSave` callback. That keeps `ReviewPage` free of fetch code, as `InventoryList`'s `onAddFood` is.

## Complexity Tracking

No violations.
