# Feature Specification: Scan Multiple Products (US 3.2)

**Feature Branch**: `003-scan-multiple-products`

**Created**: 2026-11-14

**Status**: Draft

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Prove the library works on iPhone Safari (Priority: P1 — Spike)

A developer (Rin) holds a real product barcode in front of an iPhone running Safari and confirms that a chosen library successfully decodes it over HTTPS.

**Why this priority**: Every subsequent task depends on knowing which library to use (or falling back to manual entry). This must be resolved by Saturday night.

**Independent Test**: On a real iPhone over HTTPS, decode at least one real EAN-13 or UPC-A barcode using `@zxing/browser` or `html5-qrcode`; record success or failure and post the verdict in the team chat.

**Acceptance Scenarios**:

1. **Given** a real iPhone running Safari and an HTTPS connection, **When** the spike code runs and a barcode is held in front of the camera, **Then** the library either decodes successfully (yes) or fails with a documented reason (no), and the verdict is posted in the team chat by Saturday night.
2. **Given** both libraries fail, **When** the verdict is posted, **Then** the fallback plan (manual entry + quick-add) is stated explicitly.

---

### User Story 2 - Open the camera, handle permission states, decode continuously, debounce re-reads, and provide a manual fallback (Priority: P1)

A user opens the scanner screen. The camera starts automatically, reads barcodes one by one without any button press, flashes the screen on each success, ignores the same code read twice within 2 seconds, and offers a text field to type a barcode number if the camera is unavailable or the barcode won't scan.

**Why this priority**: Core scanning capability — nothing else works without this.

**Independent Test**: Open the scanner page on iPhone Safari; grant permission → camera starts. Deny permission → denial message and manual field appear. Scan the same item three times in 2 seconds → one row added. Scan again 3 seconds later → second row added. Type a valid barcode → row added. Type letters → rejected.

**Acceptance Scenarios**:

1. **Given** camera permission has not been granted, **When** the scanner screen opens, **Then** a permission prompt appears; granting it starts the camera feed.
2. **Given** camera permission is denied, **When** the scanner screen opens, **Then** a readable error message appears alongside the manual-entry field; no blank screen.
3. **Given** the camera feed is active, **When** a barcode is decoded, **Then** the screen flashes (white overlay); `navigator.vibrate` is NOT called.
4. **Given** a barcode was just decoded, **When** the same barcode is decoded again within ~2 seconds, **Then** no new row is added.
5. **Given** the same barcode is decoded more than 2 seconds after the last decode, **When** it is decoded again, **Then** a new row is added.
6. **Given** the manual-entry field, **When** the user types a valid numeric barcode and submits, **Then** a row is added via the same product-lookup path as a camera scan.
7. **Given** the manual-entry field, **When** the user submits empty or non-numeric input, **Then** an inline validation message is shown and no row is added.

---

### User Story 3 - Scan session list and location picker on the same screen (Priority: P2)

As a user scans products the results accumulate in a live list below the camera. Each entry shows the product name from a lookup; failed lookups show a blank, focused name field. A location picker (Fridge / Freezer / Unknown, default Unknown) sets where new rows are saved. The user can remove any row or add a blank row manually.

**Why this priority**: Without the list the user has no record of what they've scanned; without the picker items land in the wrong module.

**Independent Test**: Scan an unknown barcode → row appears with blank focused name field, barcode retained. Change picker to Freezer, scan a product → new row carries "Freezer"; prior rows unchanged. Tap remove on one row → only that row disappears.

**Acceptance Scenarios**:

1. **Given** a decode succeeds, **When** the lookup returns a product name, **Then** a row with the name appears in the list within 1 second.
2. **Given** a decode succeeds, **When** the lookup returns 404, **Then** a row with a blank, focused name field and the barcode value appears.
3. **Given** the picker is set to Freezer, **When** a new item is scanned, **Then** that row's location is Freezer; existing rows are unchanged.
4. **Given** rows are in the list, **When** the user taps remove on one row, **Then** only that row is deleted.
5. **Given** the scanner screen, **When** the user taps "Add item manually", **Then** a blank row (no barcode) with a focused name field is added.
6. **Given** the same barcode is intentionally scanned twice (after the debounce window), **When** both decodes succeed, **Then** two separate rows appear.

---

### User Story 4 - Hand off session rows to the review screen and use the real product endpoint (Priority: P2)

When the user is done scanning, a "Review" button sends all session rows to Andrew's review screen in the agreed shape. After riz's backend lands, mock calls are replaced with real `GET /products/{barcode}` calls.

**Why this priority**: Without the handoff the scanner is a dead end and nothing gets saved.

**Independent Test**: Scan several products, tap "Review" → Andrew's review screen opens with all rows pre-filled. With real backend live, a known product shows its real name and brand.

**Acceptance Scenarios**:

1. **Given** at least one row in the session list, **When** the user taps "Review", **Then** Andrew's review screen opens with all rows pre-filled in the agreed shape.
2. **Given** the session list is empty, **When** the user views the screen, **Then** the "Review" button is disabled or shows a warning.
3. **Given** the real `GET /products/{barcode}` endpoint is live, **When** a known barcode is scanned, **Then** the row shows the real product name and brand from the backend.
4. **Given** a network error on the product lookup, **When** the error occurs, **Then** a row is still added (blank name) and the scanner does not crash.

---

### User Story 5 - End-to-end iPhone test and README (Priority: P3)

The full scan → review → save flow is tested on a real iPhone with Andrew; bugs in Rin's code are fixed; a scanner README section is written.

**Why this priority**: Validation and documentation — nothing ships without this.

**Independent Test**: On a real iPhone over HTTPS: scan 3+ products, fix on review screen, Save all → items appear in inventory list with effective dates. README section is merged.

**Acceptance Scenarios**:

1. **Given** a real iPhone over HTTPS, **When** the full flow (scan → review → save) is completed, **Then** all scanned items appear in the inventory list with effective expiration dates and no crashes.
2. **Given** the README, **When** a new team member reads the scanner section, **Then** they can find how to open the scanner, the HTTPS requirement, the manual fallback, and what happens when a product isn't found.

---

### Edge Cases

- What if both barcode libraries fail on iPhone Safari? → Fall back to manual entry plus the quick-add list (decided in T-2 spike).
- What if a product lookup takes more than 3 seconds? → Show a loading state on the row; scanner stays active.
- What if the camera is revoked mid-session? → Video track `'ended'` event detected → transition to denied state; session rows are preserved.
- What if the user submits the same barcode manually that is currently debounced? → Manual submission follows the same debounce check.
- What if no camera device exists? → Show a "no camera found" message; manual field is always visible.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The scanner MUST work on iPhone Safari and Android Chrome (confirmed by spike).
- **FR-002**: The `BarcodeDetector` native API MUST NOT be used (not supported on iPhone Safari).
- **FR-003**: `navigator.vibrate` MUST NOT be called; screen flash is the only success feedback.
- **FR-004**: Camera permission MUST be requested via `getUserMedia`; all three outcomes (granted, denied, no-camera) MUST render distinct UI.
- **FR-005**: Re-reads of the same barcode within ~2 seconds MUST be suppressed; the same barcode after 2 seconds MUST add a new row.
- **FR-006**: The manual-entry field MUST reject empty and non-numeric input with an inline message.
- **FR-007**: The session list and camera feed MUST be visible simultaneously on one screen.
- **FR-008**: Each decoded barcode MUST trigger `GET /products/{barcode}`; a 404 MUST still produce a row with a blank, focused name field.
- **FR-009**: The location picker MUST default to `Unknown` and its value at decode time MUST be stored on the row; changing the picker MUST NOT retroactively update existing rows.
- **FR-010**: The "Review" button MUST be disabled when the session list is empty; when active it MUST pass all rows to the review screen in the agreed shape.
- **FR-011**: On unmount the camera stream MUST be stopped (`getTracks().forEach(t => t.stop())`).

### Key Entities

- **Session Row**: One scanned entry — holds `barcode` (nullable), `name` (nullable until filled), `category` (from picker), `food_type` (from lookup or null).
- **Permission State**: One of `idle`, `requesting`, `granted`, `denied`, `no-camera` — drives which UI renders.
- **Debounce Record**: Per-barcode timestamp of last decode; suppresses re-reads within ~2 seconds.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Library verdict (yes/no for iPhone Safari) is in the team chat by Saturday night.
- **SC-002**: Opening the scanner on iPhone Safari and granting permission shows the camera feed within 2 seconds.
- **SC-003**: Denying permission never results in a blank or crashed screen.
- **SC-004**: Holding one barcode in front of the camera for 5 seconds produces exactly one session row.
- **SC-005**: A new row appears in the session list within 1 second of a successful decode.
- **SC-006**: All session rows arrive on the review screen when "Review" is tapped.
- **SC-007**: The full scan → review → save flow completes on iPhone Safari with no unhandled errors before the Tuesday deadline.

## Assumptions

- HTTPS is handled separately (tunnel for dev, deployed environment for final test); this spec assumes HTTPS is available.
- Andrew's review screen (US-2.4) exists and accepts rows in the agreed shape before T-5 is merged.
- Riz's `GET /products/{barcode}` endpoint (US-9-T-1) is available before mocks are swapped in T-5.
- Donovan's inventory list (US-3.3) is live before the T-6 end-to-end test.
- The team approves the chosen barcode library before it is added to `package.json`.
