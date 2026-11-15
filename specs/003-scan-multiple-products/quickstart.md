# Quickstart Validation Guide: Scan Multiple Products (US 3.2)

**Feature**: `003-scan-multiple-products`
**Date**: 2026-11-14

---

## Prerequisites

- `cd frontend && npm ci` done
- App served over **HTTPS** or on `localhost` (required for `getUserMedia`)
- A real product with an EAN-13 or UPC-A barcode available for scanning
- For phone scenarios: iPhone running Safari, connected to the same HTTPS URL

---

## T-2: Spike — Library works on iPhone Safari

1. Set up an HTTPS tunnel to localhost (ngrok / localtunnel).
2. Open the tunnel URL on a real iPhone in Safari.
3. Run spike code using `@zxing/browser`: hold a product barcode in front of the rear camera.
4. **Expected**: Barcode decoded and value logged/displayed. If not, repeat with `html5-qrcode`.
5. Post verdict in team chat by Saturday night.

---

## T-3: Camera + decode + debounce + manual fallback

**Scenario A — Happy path (grant)**
1. Clear camera permissions for the site. Open scanner page.
2. Grant permission when prompted.
3. **Expected**: Camera feed appears within 2 seconds.

**Scenario B — Denied**
1. Block camera permission in browser settings. Open scanner page.
2. **Expected**: Error message visible; manual-entry field visible; no blank screen.

**Scenario C — Debounce**
1. Hold one product barcode in front of camera continuously for 5 seconds.
2. **Expected**: Exactly one row appears in the session list.
3. Wait 3 seconds, present the same barcode again.
4. **Expected**: Second row appears.

**Scenario D — Screen flash**
1. Scan any barcode.
2. **Expected**: Brief white flash on screen. No vibration (check on iPhone Safari).

**Scenario E — Manual entry valid**
1. Type a numeric barcode in the manual field. Submit.
2. **Expected**: Row added to session list.

**Scenario F — Manual entry invalid**
1. Submit empty field. Submit field with letters.
2. **Expected**: Inline validation message; no row added.

---

## T-4: Session list + location picker

**Scenario A — Unknown barcode**
1. Scan or type a barcode not in the product database (use a random number).
2. **Expected**: Row appears with blank, focused name field; barcode value visible on the row.

**Scenario B — Location picker**
1. Change picker to Freezer. Scan a product.
2. **Expected**: New row shows Freezer. Prior rows unchanged.

**Scenario C — Remove row**
1. Scan 3 items. Tap remove on the middle row.
2. **Expected**: Middle row gone; first and third rows remain in order.

**Scenario D — Add item manually button**
1. Tap "Add item manually".
2. **Expected**: Blank row with focused name field added; no barcode on the row.

**Scenario E — Same item twice**
1. Wait for debounce window (2 s+). Scan same barcode again.
2. **Expected**: Two rows with the same product name.

---

## T-5: Handoff + real endpoint

**Scenario A — Review button**
1. Scan at least one item. Tap "Review".
2. **Expected**: Andrew's review screen opens with all rows pre-filled.

**Scenario B — Empty list**
1. Open scanner with no rows. Check "Review" button.
2. **Expected**: Button disabled or warning shown.

**Scenario C — Real endpoint (after riz pushes)**
1. Scan a known product barcode.
2. **Expected**: Row shows real product name and brand from backend (not mock).

---

## T-6: Full end-to-end on iPhone

1. Open scanner on iPhone over HTTPS.
2. Scan 3+ different products.
3. Confirm session list shows correct names (blank for unknowns).
4. Tap Review → Andrew's review screen opens.
5. Edit one name and one location. Tap Save all.
6. **Expected**: All items appear in the inventory list (Donovan's screen) with effective expiration dates and status labels.

---

## Automated Test Run

```bash
cd frontend && npm test -- --testPathPattern="Scanner|CameraPermission|SessionList|LocationPicker|ManualBarcode"
```

Each test name must start with the task ID, e.g.:
- `US-3.2-T-3 camera granted renders feed`
- `US-3.2-T-3 debounce same barcode within 2s adds one row`
- `US-3.2-T-4 unknown barcode adds blank focused row`
- `US-3.2-T-4 location picker default is unknown`
- `US-3.2-T-5 review button disabled when list empty`
