# Research: Scan Multiple Products (US 3.2)

**Feature**: `003-scan-multiple-products`
**Phase**: 0 — Research & unknowns resolution
**Date**: 2026-11-14

---

## Decision 1: Barcode decoding library

**Decision**: Try `@zxing/browser` first; fall back to `html5-qrcode` if it fails on iPhone Safari. The spike (T-2) produces the final answer.

**Rationale**: `@zxing/browser` is actively maintained, supports continuous decode via `BrowserMultiFormatReader`, and has known iPhone Safari support with `getUserMedia`. `html5-qrcode` wraps ZXing under the hood but adds a UI layer that may conflict with our custom session-list UI. Neither relies on the native `BarcodeDetector` API, which is absent on iPhone Safari as of iOS 17. The spike tests both against a real device so the team isn't guessing.

**Alternatives considered**:
- **Native `BarcodeDetector` API**: Explicitly ruled out — not on iPhone Safari.
- **QuaggaJS**: Older, less maintained; doesn't support as many formats.
- **Dynamsoft**: Commercial; ruled out (no new dependencies without team OK).

---

## Decision 2: Camera permission API

**Decision**: Call `navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })` on mount. Classify `DOMException` names to determine UI state. Optionally pre-check with `navigator.permissions.query({ name: 'camera' })` on Chrome/Edge (not available on Safari — treat its absence silently).

**Rationale**: `getUserMedia` is the only cross-browser API that both requests permission and returns a usable `MediaStream`. The `facingMode: 'environment'` constraint points to the rear camera by default on mobile, which is correct for barcode scanning. Classifying the `DOMException` name maps cleanly to the three UI states required by T-3.

**Error classification**:
| Exception | UI state | Message |
|---|---|---|
| `NotAllowedError` | denied | "Camera access was denied. Allow it in device settings and reload." |
| `NotFoundError` | no-camera | "No camera found. Use manual entry below." |
| `NotReadableError` | denied | "Camera is in use by another app. Close it and try again, or use manual entry." |
| track `'ended'` event | denied | "Camera access was removed. Allow it again or use manual entry." |

---

## Decision 3: Debounce approach

**Decision**: Keep a `Map<string, number>` (barcode → timestamp in ms) in component state or a ref. On each decode, check if `Date.now() - lastSeen < 2000`; if so, ignore. Update the map on every accepted decode.

**Rationale**: A `Map` keyed by barcode string is O(1) lookup and handles multiple barcodes in the same session independently. Using a `useRef` (not `useState`) avoids triggering re-renders on every decode event while keeping the value stable across renders.

**Alternatives considered**:
- RxJS `debounceTime`: adds a dependency; overkill for one field.
- Single "last barcode" string: would incorrectly suppress alternating scans of two different products.

---

## Decision 4: Screen flash (no vibration)

**Decision**: On decode success, briefly toggle a full-screen white `div` overlay (opacity 0 → 1 → 0 over ~150 ms) using a boolean state flag. `navigator.vibrate` is never called.

**Rationale**: iPhone Safari does not support the Vibration API. A visual flash is universally supported and gives clear feedback. 150 ms is fast enough not to obscure the camera feed.

---

## Decision 5: Session list state management

**Decision**: Store session rows in a `useState` array in `ScannerPage`. Each row is a plain object: `{ id: string, barcode: string | null, name: string, food_type: string | null, category: string, loading: boolean }`. No global state manager needed — the list lives only for the duration of one scan session and is passed to the review screen on navigation.

**Rationale**: The session list is ephemeral (not persisted), small (bounded by one shopping trip), and owned by one screen. `useState` in the page component is the simplest correct approach and keeps everything Rin can explain line by line.

---

## Decision 6: Product lookup (mock → real)

**Decision**: Encapsulate `GET /products/{barcode}` in `frontend/src/services/productApi.ts`. T-4 uses a mock implementation in that file; T-5 swaps it for a real `fetch` call. The rest of the code never changes.

**Rationale**: Separating the API call into one file means the swap in T-5 is a one-file change. This also makes the function easy to mock in tests without patching `global.fetch`.

---

## Decision 7: Handoff shape to review screen

**Decision**: Each row passed to Andrew's review screen must be a `ScannedRow` object matching the `POST /items/batch` body shape from `docs/api-contract.md`: `{ barcode: string | null, name: string, category: "fridge" | "freezer" | "unknown", food_type: string | null }`. The `quantity` field (default 1) is added by the review screen per the sprint plan.

**Rationale**: Using the contract shape directly means no transformation is needed between the scanner and the batch endpoint. Andrew and Rin agree on this shape and the route before T-5 is coded.

---

## Decision 8: Testing approach

**Decision**: Vitest + React Testing Library. Mock `navigator.mediaDevices.getUserMedia` and `productApi.ts` via `vi.mock`. All test names start with the task ID (e.g. `US-3.2-T-3 camera granted renders feed`). No E2E test framework — phone check on Tuesday is manual per quickstart.

**Rationale**: `getUserMedia` cannot run in jsdom. RTL lets us assert UI state for each mocked outcome. Per constitution III every acceptance criterion in a task file needs at least one automated test.
