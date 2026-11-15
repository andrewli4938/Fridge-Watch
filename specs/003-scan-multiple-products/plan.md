# Implementation Plan: Scan Multiple Products (US 3.2)

**Branch**: `003-scan-multiple-products` | **Date**: 2026-11-14 | **Spec**: [spec.md](spec.md)

## Summary

Five graded tasks (T-2 through T-6) build a barcode scanner screen for FridgeWatch: a Saturday spike picks the library and proves iPhone Safari support; T-3 adds the camera component with permission handling, continuous decode, 2-second debounce, and manual-entry fallback; T-4 adds the scan session list and location picker on the same screen; T-5 wires the "Review" handoff to Andrew's screen and swaps mocks for real API calls; T-6 runs end-to-end on iPhone and writes the README section. All work is frontend-only — no new backend endpoints.

## Technical Context

**Language/Version**: TypeScript, React 18

**Primary Dependencies**: barcode library chosen in T-2 spike (`@zxing/browser` or `html5-qrcode`), no other new runtime deps without team OK

**Storage**: N/A — session state is in-memory only

**Testing**: Vitest + React Testing Library; `vi.mock` for `getUserMedia` and `productApi.ts`

**Target Platform**: iPhone Safari (primary), Android Chrome; desktop Chrome/Firefox on localhost for dev

**Project Type**: Web application — frontend feature only

**Performance Goals**: Camera feed visible within 2 s of permission grant; new row in session list within 1 s of decode

**Constraints**: HTTPS required for `getUserMedia` on mobile; `BarcodeDetector` API forbidden; `navigator.vibrate` forbidden

**Scale/Scope**: 1 page, ~6 components, ~15 unit tests

## Constitution Check

| Principle | Check | Notes |
|-----------|-------|-------|
| I. Human Understanding | ✅ | Tasks are sized so Rin can explain each piece line by line |
| II. Code Consistency | ✅ | TypeScript, PascalCase components, camelCase vars, named exports, `docs/code-style.md` |
| III. Test Before Merge | ✅ | Every AC in each task file gets ≥1 test named with the task ID |
| IV. Review Before Merge | ✅ | PR per task branch; one reviewer required |
| V. Contract-Driven | ✅ | `GET /products/{barcode}` and `POST /items/batch` shapes taken from `docs/api-contract.md` |
| VI. Spec Before Code | ✅ | This spec folder exists before any implementation; each task branch starts with its task file |

**Gate: PASS** ✅

## Project Structure

### Documentation (this feature)

```text
specs/003-scan-multiple-products/
├── spec.md
├── plan.md              ← this file
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── ui-contract.md
├── tasks.md
└── checklists/
    └── requirements.md
```

### Source Code

```text
frontend/
└── src/
    ├── pages/
    │   └── ScannerPage.tsx               ← main page; composes all components
    ├── components/
    │   ├── CameraPermission.tsx           ← permission state machine + getUserMedia
    │   ├── PermissionDenied.tsx           ← denied/revoked UI
    │   ├── NoCameraFound.tsx              ← no-camera UI
    │   ├── ManualBarcodeEntry.tsx         ← type-the-number fallback
    │   ├── ScanSessionList.tsx            ← live list of scanned rows
    │   ├── LocationPicker.tsx             ← Fridge/Freezer/Unknown picker
    │   └── ReviewButton.tsx              ← "Review" button (disabled when empty)
    ├── hooks/
    │   └── useBarcodeDebounce.ts          ← 2-second debounce ref logic
    └── services/
        └── productApi.ts                  ← GET /products/{barcode} (mock → real in T-5)

    __tests__/ (co-located as *.test.tsx):
    ├── CameraPermission.test.tsx
    ├── ManualBarcodeEntry.test.tsx
    ├── ScanSessionList.test.tsx
    ├── LocationPicker.test.tsx
    └── ReviewButton.test.tsx
```

**Structure Decision**: Web application (frontend only). No backend files touched.
