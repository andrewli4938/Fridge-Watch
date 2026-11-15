# UI & API Contracts: Scan Multiple Products (US 3.2)

**Feature**: `003-scan-multiple-products`
**Type**: Frontend component contracts + API usage
**Date**: 2026-11-14

---

## API Endpoints Used (from `docs/api-contract.md`)

### `GET /products/{barcode}`
- **Called by**: `frontend/src/services/productApi.ts` after each barcode decode
- **200 response**: `{ barcode: string, name: string, food_type: string | null }`
- **404 response**: row is still added with `name: ""` and `food_type: null`
- **Network error**: row still added; inline error shown on row; scanner does not crash

### `POST /items/batch` *(called by review screen, not scanner)*
- **Scanner's responsibility**: pass rows in compatible shape (see Handoff Contract below)

---

## Component Contracts

### `<CameraPermission>`
```
props:
  onFallback: () => void        // called when user taps "Enter barcode manually"
  children: (stream: MediaStream) => ReactNode  // rendered when state = 'granted'

internal state:
  permissionState: 'idle' | 'requesting' | 'granted' | 'denied' | 'no-camera'
  stream: MediaStream | null
  errorMessage: string | null
```

### `<LocationPicker>`
```
props:
  value: 'fridge' | 'freezer' | 'unknown'
  onChange: (value: 'fridge' | 'freezer' | 'unknown') => void

default value: 'unknown'
options displayed: 'Fridge', 'Freezer', 'Unknown'
```

### `<ManualBarcodeEntry>`
```
props:
  onSubmit: (barcode: string) => void   // called with validated numeric barcode

validation:
  - empty string → inline message "Please enter a numeric barcode"; no submit
  - non-numeric characters → same inline message; no submit
```

### `<ScanSessionList>`
```
props:
  rows: ScannedRow[]
  onRemove: (id: string) => void
  onNameChange: (id: string, name: string) => void
  onAddBlank: () => void

row display: barcode (or "—"), name (or focused blank input), category, loading indicator
```

### `<ReviewButton>`
```
props:
  rows: ScannedRow[]
  onReview: () => void

disabled: when rows.length === 0
label: "Review" or "Done scanning"
```

---

## Handoff Contract (scanner → review screen)

**Agreed with Andrew before T-5 is coded.** The scanner navigates to Andrew's review route and passes:

```typescript
type HandoffRow = {
  barcode: string | null;
  name: string;
  category: 'fridge' | 'freezer' | 'unknown';
  food_type: string | null;
};
// passed as route state or prop — route path TBD with Andrew
```

This shape is a subset of `POST /items/batch`'s request body. Andrew's review screen adds `quantity` (default 1) before calling the batch endpoint.

---

## No New Backend Endpoints

This feature introduces no new backend API endpoints. All backend work (product cache table, `GET /products/{barcode}`, `POST /items/batch`) is owned by riz (US-9-T-1) and Andrew (US-2.4-T-X).
