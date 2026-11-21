# Implementation Plan: Bulk Edit Selected Rows (US-7-T-3)

**Branch**: `task/US-7-T-3` | **Date**: 2026-11-21 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/008-bulk-edit-rows/spec.md` (issue #90)

## Summary

Frontend only, inside `ReviewPage`. Add a `selectedIds: Set<string>` state, a checkbox column ("Select row n" plus a "Select all" header checkbox), and a new `BulkActionBar` component. While anything is selected, the bar shows "<n> selected", "Clear selection", and three field + Apply pairs (location, food type, opened date).
Applying calls the pure `applyToSelected(rows, selectedIds, changes)` from `lib/reviewRows.ts`. Removing a row also removes its id from the selection. Save all (US-7-T-2) already sends whatever the rows hold.

## Technical Context

**Language/Version**: TypeScript + React 19

**Primary Dependencies**: Existing only

**Storage**: None (screen state)

**Testing**: Vitest + Testing Library

**Target Platform**: Web (desktop and phone)

**Project Type**: Web application; `frontend/` only

**Performance Goals**: Trivial (tens of rows)

**Constraints**: Allowed values from `docs/api-contract.md` (reuse `FOOD_TYPES`); no new dependency; don't edit `components/ui/` or `ScannerPage.tsx`

**Scale/Scope**: One pure helper, one small component, `ReviewPage` changes, tests

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Learning-first | One pure helper, one presentational component, small state additions | Pass |
| II. Consistency | Named exports, PascalCase component, same labelling style as US-7-T-1 | Pass |
| III. Test before merge | `US-7-T-3 ACn` test per criterion; helper gets edge-case tests | Pass |
| IV. Review before merge | PR `Closes #90`, merged after US-7-T-1 (#93) and US-7-T-2 | Pass |
| V. Contract-driven | No API use beyond US-7-T-2; values match the contract | Pass |
| VI. Issue/spec first | Task file `docs/tasks/sprint-3/US-7-T-3.md` first commit after US-7-T-2's, tagged `US-7-T-3-base` | Pass |
| Stop rule: schema change | None | Pass |

**Post-design re-check**: Pass.

## Project Structure

### Documentation (this feature)

```text
specs/008-bulk-edit-rows/
├── plan.md, research.md, data-model.md, quickstart.md
├── contracts/bulk-bar.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
frontend/src/
├── lib/reviewRows.ts                  # + BulkChanges, applyToSelected
├── lib/reviewRows.test.ts             # + tests
├── components/BulkActionBar.tsx       # new: count, clear, three field + Apply pairs
├── pages/ReviewPage.tsx               # + selection state, checkbox column, bar
└── pages/ReviewPage.test.tsx          # + tests
```

**Structure Decision**: `BulkActionBar` goes in `components/` (like `ReviewButton`) because it is a self-contained piece of UI with its own local field state. That keeps `ReviewPage` from growing three more pieces of state.

## Complexity Tracking

No violations.
