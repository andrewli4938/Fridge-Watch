# Data Model: Scan Multiple Products (US 3.2)

**Feature**: `003-scan-multiple-products`
**Phase**: 1 — Design
**Date**: 2026-11-14

---

## Client-Side Only

This feature introduces no new database tables or columns. All state is in-memory for the duration of one scan session. The only data written to the backend is via `POST /items/batch` (called by Andrew's review screen, not by the scanner).

---

## Session Row

The core data unit that flows through the scanner screen and into the review screen.

| Field | Type | Required | Source | Notes |
|-------|------|----------|--------|-------|
| `id` | `string` | Yes | `crypto.randomUUID()` on creation | Stable key for React list rendering; never sent to backend |
| `barcode` | `string \| null` | No | Decoded by library or typed in manual field; null for "Add item manually" rows | Stored even on 404 lookup |
| `name` | `string` | No | Product lookup response or user-typed | Blank string until lookup succeeds or user types |
| `food_type` | `string \| null` | No | Product lookup response | One of the allowed values from `docs/api-contract.md`, or null |
| `category` | `"fridge" \| "freezer" \| "unknown"` | Yes | Location picker value at time of decode | Maps to `category` in the API contract |
| `loading` | `boolean` | Yes | `true` while `GET /products/{barcode}` is in flight | Drives loading indicator on the row |

---

## Permission State Machine

```
         ┌─────────┐
         │  idle   │  (component mounted, getUserMedia not yet called)
         └────┬────┘
              │ mount
              ▼
      ┌──────────────┐
      │  requesting  │  (getUserMedia in flight — show spinner)
      └──┬───────────┘
         │                      │
   stream resolves         DOMException
         │                      │
         ▼               ┌──────┴───────┐
   ┌──────────┐          │   denied     │  (NotAllowedError / NotReadableError / track ended)
   │ granted  │          └──────────────┘
   └────┬─────┘
        │                ┌──────────────┐
        │  NotFoundError │  no-camera   │
        └────────────────┴──────────────┘
              track 'ended' → denied
```

---

## Debounce Record

A `React.MutableRefObject<Map<string, number>>` — a ref (not state) holding barcode → last-decoded timestamp (ms). Never triggers a re-render.

```
Map {
  "5901234123457" → 1731640800000,   // EAN-13 decoded at this epoch ms
  "012345678905"  → 1731640801500,   // UPC-A decoded later
}
```

---

## Component Hierarchy

```
<ScannerPage>
  ├── <LocationPicker>              value, onChange
  ├── <CameraPermission>            onFallback, children
  │     ├── (granted)  → <CameraFeed stream onDecode />
  │     ├── (denied)   → <PermissionDenied message onFallback />
  │     └── (no-camera)→ <NoCameraFound message onFallback />
  ├── <ManualBarcodeEntry>          onSubmit
  ├── <ScanSessionList>             rows onRemove onNameChange
  └── <ReviewButton>                rows (disabled when empty)
```

---

## ScannedRow TypeScript Interface

```typescript
interface ScannedRow {
  id: string;                              // local only
  barcode: string | null;
  name: string;
  food_type: string | null;
  category: 'fridge' | 'freezer' | 'unknown';
  loading: boolean;
}
```

---

## Handoff Shape (scanner → review screen)

The scanner passes rows to the review screen as `Omit<ScannedRow, 'id' | 'loading'>[]` — stripping the internal fields before navigation. Andrew's review screen adds `quantity` (default 1) before calling `POST /items/batch`.

---

## Product Lookup Response (from `docs/api-contract.md`)

`GET /products/{barcode}` → `200 { barcode: string, name: string, food_type: string | null }` or `404`.
