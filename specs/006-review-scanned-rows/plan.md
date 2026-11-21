# Implementation Plan: Review Scanned Rows (US-7-T-1)

**Branch**: `task/US-7-T-1` | **Date**: 2026-11-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/006-review-scanned-rows/spec.md` (issue #88)

## Summary

Frontend only. A new `ReviewPage` takes the `HandoffRow[]` that `ScannerPage` already passes to
`onReview` and shows them as an editable table with six fields per row, a Remove button per row,
and a "No date" flag. Undated rows are listed first. Row logic lives in small pure functions in
`frontend/src/lib/reviewRows.ts`: make review rows, check for a date, order rows, check shelf life.
`App` gets a `screen` state (`'inventory' | 'scanner' | 'review'`), a "Scan food" button in the
header, and back buttons, so the flow works in the browser with no router. No backend, contract
or schema change.

## Technical Context

**Language/Version**: TypeScript + React 19 (frontend)

**Primary Dependencies**: Existing only (React, Tailwind). No new packages.

**Storage**: None. Review rows live in `ReviewPage` component state until saved (US-7-T-2).

**Testing**: Vitest + Testing Library (`*.test.ts` for pure logic, `*.test.tsx` for components)

**Target Platform**: Web (desktop and phone browsers)

**Project Type**: Web application; this task touches `frontend/` only

**Performance Goals**: A scan session holds tens of rows; re-sorting on every edit is trivial

**Constraints**: Field names and allowed values follow `docs/api-contract.md` so US-7-T-2 can send
rows to `POST /items/batch` unchanged; don't edit Rin's `ScannerPage.tsx` or the generated
`components/ui/`; no new dependency

**Scale/Scope**: 1 lib file, 1 page, 1 shared constant, small `App.tsx` edit, 3 test files

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Learning-first | Four short pure functions plus one page component; each explainable line by line | Pass |
| II. Consistency | camelCase functions, PascalCase components/types, named exports, contract field names in snake_case | Pass |
| III. Test before merge | Pure functions get happy-path and edge-case tests; every acceptance criterion gets a test named `US-7-T-1 …`; manual browser check in quickstart | Pass |
| IV. Review before merge | One PR from `task/US-7-T-1`, `Closes #88` | Pass |
| V. Contract-driven | Reuses `category`, `food_type`, `printed_expiration_date`, `opened_date`, `shelf_life_days` and the allowed food types from the contract; contract not changed | Pass |
| VI. Issue/spec first | Issue #88 exists; task file `docs/tasks/sprint-3/US-7-T-1.md` is the first commit, tagged `US-7-T-1-base` | Pass (task file written before implementation) |
| Quality 2: no unnecessary deps | No router or table library; view switch is plain state | Pass |
| Quality 3: error handling | No network calls in this task; invalid shelf life is shown inline | Pass |
| File ownership | `ScannerPage.tsx` (US-9) used through its existing `onReview` prop, not edited | Pass |
| Stop rule: schema change | None | Pass |

**Post-design re-check**: Pass. The design adds no endpoint, field or dependency.

## Project Structure

### Documentation (this feature)

```text
specs/006-review-scanned-rows/
├── plan.md                    # This file
├── research.md                # Phase 0
├── data-model.md              # Phase 1
├── quickstart.md              # Phase 1
├── contracts/review-page.md   # Phase 1: ReviewPage props and handoff
├── checklists/requirements.md
└── tasks.md                   # /speckit-tasks
```

### Source Code (repository root)

```text
frontend/src/
├── types/foodItem.ts          # + FOOD_TYPES, FoodType (allowed food types from the contract)
├── lib/reviewRows.ts          # new: ReviewRow, toReviewRows, hasNoDate, orderForReview, isValidShelfLife
├── lib/reviewRows.test.ts     # new: pure-function tests
├── pages/ReviewPage.tsx       # new: editable review table
├── pages/ReviewPage.test.tsx  # new: component tests
├── App.tsx                    # + screen state, Scan food button, scanner/review screens
└── App.test.tsx               # + navigation tests
```

**Structure Decision**: Pages live in `frontend/src/pages/`, pure helpers in `frontend/src/lib/`,
shared types in `frontend/src/types/`, matching the existing layout. `ReviewPage` is a page (a
whole screen) rather than a component, like `ScannerPage`.

## Known limitation

`ScannerPage` also calls `window.history.pushState(..., '/review')` on Review. The app has no
router, so this only changes the address bar; going back to the inventory leaves `/review` in it.
Removing that line is Rin's file (US-9) and out of scope; reloading still loads the app normally.

## Complexity Tracking

No violations.
