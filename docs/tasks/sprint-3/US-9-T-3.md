---
id: US-9-T-3
story: US-3.2
sprint: 3
assignee: Rin
estimate_hours: 4
---

# Open the camera, handle all permission states, decode continuously, debounce re-reads, and provide a manual-entry fallback

## Description
Serves US-3.2 (Scan Multiple Products). Builds the scanner screen: requests camera permission, starts a continuous decode loop using `html5-qrcode` (chosen in US-9-T-2), flashes the screen on each successful decode, suppresses re-reads of the same barcode within ~2 seconds, and provides a type-the-number manual fallback component. Out of scope: the scan session list and location picker (US-9-T-4), handoff to the review screen (US-9-T-5), and end-to-end phone testing (US-9-T-6).
Spec: `specs/003-camera-permissions/`, `specs/004-barcode-decode-debounce/`, `specs/005-manual-barcode-fallback/`

## Specs
- **Camera permission states** (`frontend/src/components/CameraPermission.tsx`):
  - `idle → requesting → granted`: start the decode loop; render the camera feed.
  - `denied`: display the message "Camera access was denied. Allow camera access in your browser or device settings, then reload." and show the manual-entry field.
  - `no-camera`: display "No camera was found on this device." and show the manual-entry field.
  - Mid-session revoke (video track `'ended'` event): transition to `denied` state without a page reload; stop the stream.
  - On unmount: call `stream.getTracks().forEach(t => t.stop())` to release the camera.
- **Vibration**: do **not** use `navigator.vibrate` — it does not work on iPhone Safari. Use a visible screen flash (brief white overlay) as the only success feedback.
- **Continuous decode**: decode runs in a loop without a button press; each successful decode fires the flash and invokes the scan callback (`onScan(barcode)`).
- **Debounce** (`frontend/src/hooks/useDebounce.ts` or inline): ignore a barcode that was already decoded within the last ~2 seconds. The same barcode after 2 seconds is a new, intentional second scan.
- **Manual-entry fallback** (`frontend/src/components/ManualBarcodeEntry.tsx`):
  - Text input accepts numeric strings only; rejects empty or non-numeric input with an inline validation message ("Please enter a numeric barcode").
  - On submit with a valid barcode, invokes the scan callback (`onScan(barcode)`).
- **Files touched**: `frontend/src/pages/ScannerPage.tsx` (new or existing), `frontend/src/components/CameraPermission.tsx`, `frontend/src/components/ManualBarcodeEntry.tsx`.

## Requirements
- Use `html5-qrcode` (selected in US-9-T-2); do not use `BarcodeDetector` API.
- Vibration API (`navigator.vibrate`) must not be called.
- Match `docs/api-contract.md` — no new endpoints introduced by this task.
- No new runtime dependencies beyond `html5-qrcode` without team OK.
- Existing tests keep passing.
- Follow `docs/code-style.md`: PascalCase components, camelCase variables, named exports, TypeScript type hints on all props.

## Acceptance criteria
1. When camera access is requested and granted, the scanner starts the camera feed and continuous decode loop.
2. Denying camera permission (or having it previously blocked or device lacking a camera) shows the appropriate message and renders the manual-entry fallback field without a blank screen.
3. Scanning the same barcode three times within 2 seconds emits the barcode callback exactly once (debounce works).
4. Scanning the same barcode again more than 2 seconds after the last decode emits the barcode callback a second time.
5. A successful decode triggers a visible screen flash (white overlay); `navigator.vibrate` is not called.
6. Typing a valid numeric barcode into the manual-entry field and submitting emits the barcode callback.
7. Submitting an empty or non-numeric value in the manual-entry field shows an inline validation message and does not emit the barcode callback.
