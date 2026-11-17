# Tasks: Scan Multiple Products (US 3.2)

**Input**: Design documents from `specs/003-scan-multiple-products/`

**Graded task mapping**:
- Phase 2 → **US-3.2-T-2** (Spike)
- Phase 3 → **US-3.2-T-3** (Camera + decode + debounce + manual fallback)
- Phase 4 → **US-3.2-T-4** (Session list + location picker)
- Phase 5 → **US-3.2-T-5** (Handoff + real endpoint)
- Phase 6 → **US-3.2-T-6** (iPhone test + README)

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on each other)
- **[Story]**: Graded task this belongs to (US2 = T-3, US3 = T-4, US4 = T-5, US5 = T-6)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Scaffold all new files so imports work before any logic is written.

- [ ] T001 Create `frontend/src/services/productApi.ts` — export a mock `getProduct(barcode: string)` returning a hardcoded product object (name, food_type)
- [ ] T002 [P] Create `frontend/src/hooks/useBarcodeDebounce.ts` — export an empty hook stub
- [ ] T003 [P] Create `frontend/src/components/CameraPermission.tsx` — empty named export
- [ ] T004 [P] Create `frontend/src/components/PermissionDenied.tsx` — empty named export
- [ ] T005 [P] Create `frontend/src/components/NoCameraFound.tsx` — empty named export
- [ ] T006 [P] Create `frontend/src/components/ManualBarcodeEntry.tsx` — empty named export
- [ ] T007 [P] Create `frontend/src/components/ScanSessionList.tsx` — empty named export
- [ ] T008 [P] Create `frontend/src/components/LocationPicker.tsx` — empty named export
- [ ] T009 [P] Create `frontend/src/components/ReviewButton.tsx` — empty named export
- [ ] T010 [P] Create `frontend/src/pages/ScannerPage.tsx` — renders a placeholder `<h1>Scanner</h1>`
- [ ] T011 [P] Confirm test runner finds `*.test.tsx` files: run `npm test -- --testPathPattern="ScannerPage"` and verify it exits without config errors

**Checkpoint**: All files exist; app compiles; test runner works. ✅

---

## Phase 2: US-3.2-T-2 — Spike (Saturday)

**Goal**: Written yes/no verdict for iPhone Safari in the team chat by Saturday night.

**Independent Test**: Verdict message exists in team chat; fallback plan stated if both libraries fail.

- [ x] T012 Set up an HTTPS tunnel to localhost (ngrok or localtunnel) and confirm the scanner page loads on iPhone Safari over that URL
- [x ] T013 Write a minimal spike script (not in `src/` — a throwaway file or CodePen) that calls `getUserMedia` and passes the stream to `@zxing/browser`'s `BrowserMultiFormatReader`; hold a real EAN-13 barcode in front of the rear camera on iPhone Safari and record whether it decodes
- [ x] T014 If T013 fails: repeat T013 with `html5-qrcode` and record result
- [x ] T015 Post the verdict in team chat: chosen library name (or "fallback: manual entry") with one-sentence reason; spike code is discarded

**Checkpoint**: Team knows which library to use before T-3 starts. ✅

---

## Phase 3: US-3.2-T-3 — Camera + decode + debounce + manual fallback

**Goal**: Camera opens on iPhone Safari; all permission states render; debounce works; manual fallback works.

**Independent Test**: Mock `getUserMedia` resolving → children render. Mock throwing `NotAllowedError` → denial message visible. Scan same barcode 3× in 2 s → 1 row. Scan again 3 s later → 2 rows. Type valid barcode → row added. Type letters → rejected.

### Implementation for US-3.2-T-3

- [x] T016 [US2] Implement `useBarcodeDebounce.ts` in `frontend/src/hooks/useBarcodeDebounce.ts`: use a `useRef<Map<string, number>>` to track last-decoded timestamps; export `shouldAccept(barcode: string): boolean` (returns false if same barcode decoded < 2000 ms ago) and `markDecoded(barcode: string): void`
- [x] T017 [US2] Implement `CameraPermission.tsx` in `frontend/src/components/CameraPermission.tsx`: call `getUserMedia({ video: { facingMode: 'environment' } })` on mount; manage `permissionState` (`'idle' | 'requesting' | 'granted' | 'denied' | 'no-camera'`); classify `DOMException` names per [research.md](research.md); bind `stream.getVideoTracks()[0].addEventListener('ended', ...)` for mid-session revoke; call `stream.getTracks().forEach(t => t.stop())` on unmount; accept `children: (stream: MediaStream) => ReactNode` and `onFallback: () => void` props
- [x] T018 [P] [US2] Implement `PermissionDenied.tsx` in `frontend/src/components/PermissionDenied.tsx`: accept `message: string` and `onFallback: () => void`; render message text, device-settings instruction, and "Enter barcode manually" button
- [x] T019 [P] [US2] Implement `NoCameraFound.tsx` in `frontend/src/components/NoCameraFound.tsx`: accept `message: string` and `onFallback: () => void`; render no-camera message and "Enter barcode manually" button
- [x] T020 [US2] Integrate decode loop in `ScannerPage.tsx`: after permission is granted, start the barcode library's continuous-decode loop on the `MediaStream`; on each decode event call `shouldAccept(barcode)` — if accepted call `markDecoded(barcode)`, trigger a 150 ms screen flash (boolean state flag toggling a full-screen white overlay), and add a row to the session list
- [x] T021 [US2] Implement `ManualBarcodeEntry.tsx` in `frontend/src/components/ManualBarcodeEntry.tsx`: text input + submit button; reject empty string and strings containing non-numeric characters with inline message "Please enter a numeric barcode"; on valid submit call `onSubmit(barcode: string)` prop
- [x] T022 [US2] Write tests in `frontend/src/components/CameraPermission.test.tsx` (all names start with `US-3.2-T-3`):
  - Mock `getUserMedia` resolving → assert children render-prop called
  - Mock `getUserMedia` throwing `NotAllowedError` → assert denial message visible
  - Mock `getUserMedia` throwing `NotFoundError` → assert no-camera message visible
  - Track `'ended'` event fires → assert transitions to denied state
  - Assert `onFallback` called when "Enter barcode manually" tapped
- [x] T023 [P] [US2] Write tests in `frontend/src/components/ManualBarcodeEntry.test.tsx` (all names start with `US-3.2-T-3`):
  - Empty submit → no `onSubmit` call; validation message shown
  - Non-numeric submit → no `onSubmit` call; validation message shown
  - Valid numeric string → `onSubmit` called with that value

**Checkpoint**: All T-3 ACs verified on laptop webcam (localhost); tests pass. ✅

---

## Phase 4: US-3.2-T-4 — Scan session list + location picker

**Goal**: Session list and camera on same screen; picker defaults to Unknown; unknown barcodes give blank focused row; remove works; "Add item manually" works.

**Independent Test**: Mock 404 lookup → blank focused name row appears. Change picker to Freezer, decode → new row carries "freezer". Tap remove → only that row deleted.

### Implementation for US-3.2-T-4

- [ ] T024 [US3] Implement `LocationPicker.tsx` in `frontend/src/components/LocationPicker.tsx`: accept `value: 'fridge' | 'freezer' | 'unknown'` and `onChange` props; render a `<select>` or button group with options Fridge, Freezer, Unknown; default value from `ScannerPage` is `'unknown'`
- [ ] T025 [US3] Implement `ScanSessionList.tsx` in `frontend/src/components/ScanSessionList.tsx`: accept `rows: ScannedRow[]`, `onRemove(id)`, `onNameChange(id, name)`, `onAddBlank` props; render each row with barcode, name input (focused if `name === ''` and `!loading`), category, loading indicator; render remove button per row; render "Add item manually" button
- [ ] T026 [US3] Wire `addRow` logic in `ScannerPage.tsx`: when a decode is accepted (camera or manual), call `getProduct(barcode)` from `productApi.ts`; set `loading: true` on the row immediately; on 200 response set `name` and `food_type`; on 404 leave `name: ''` and focus the name input; on error leave `name: ''` and show inline row error
- [ ] T027 [US3] Wire `LocationPicker` in `ScannerPage.tsx`: hold `category` in state (default `'unknown'`); each new row inherits the picker value at the moment `addRow` is called; changing the picker does not update existing rows
- [ ] T028 [P] [US3] Implement `ReviewButton.tsx` in `frontend/src/components/ReviewButton.tsx`: accept `rows: ScannedRow[]` and `onReview: () => void`; disabled (or `aria-disabled`) when `rows.length === 0`; label "Review"
- [ ] T029 [US3] Write tests in `frontend/src/components/ScanSessionList.test.tsx` (all names start with `US-3.2-T-4`):
  - 404 lookup → row with blank, focused name field and barcode value retained
  - Picker is Freezer at decode time → row `category` is `'freezer'`; prior rows unchanged
  - Tap remove on row 2 of 3 → rows 1 and 3 remain in order
  - Tap "Add item manually" → blank row with focused name field added
  - Same barcode decoded twice (after debounce window) → two separate rows
- [ ] T030 [P] [US3] Write tests in `frontend/src/components/LocationPicker.test.tsx` (all names start with `US-3.2-T-4`):
  - Default render shows "Unknown" selected
  - Selecting "Freezer" calls `onChange` with `'freezer'`

**Checkpoint**: All T-4 ACs verified on laptop; tests pass; camera and session list visible simultaneously on screen. ✅

---

## Phase 5: US-3.2-T-5 — Handoff + real endpoint swap

**Goal**: "Review" button passes all rows to Andrew's screen; real `GET /products/{barcode}` replaces mock after riz pushes.

**Independent Test**: Scan items → tap Review → Andrew's screen pre-filled. Empty list → Review button disabled. With real backend: known barcode → real name shown.

### Implementation for US-3.2-T-5

- [ ] T031 [US4] Agree route path and `HandoffRow` shape with Andrew before writing any code; document the agreed route in a comment at the top of `ScannerPage.tsx`
- [ ] T032 [US4] Implement navigation in `ScannerPage.tsx`: when "Review" tapped, navigate to Andrew's route passing `rows.map(({ barcode, name, category, food_type }) => ({ barcode, name, category, food_type }))` as route state (strip `id` and `loading`)
- [ ] T033 [US4] Swap `productApi.ts` mock for a real `fetch` call to `GET /products/{barcode}` once riz's backend is live; keep the same function signature so no other files change
- [ ] T034 [US4] Write tests in `frontend/src/components/ReviewButton.test.tsx` (all names start with `US-3.2-T-5`):
  - Empty rows → button is disabled
  - Non-empty rows → `onReview` called on click
- [ ] T035 [P] [US4] Manual smoke test with real endpoint: scan a known product barcode with real backend running; confirm name and brand appear from the API response (not the mock)

**Checkpoint**: All T-5 ACs verified; Andrew confirms review screen receives correct rows. ✅

---

## Phase 6: US-3.2-T-6 — iPhone end-to-end test + README

**Goal**: Full flow works on iPhone Safari; bugs in Rin's code fixed; README section merged.

**Independent Test**: Full quickstart.md T-6 scenario passes on iPhone; README section readable and accurate.

### Implementation for US-3.2-T-6

- [ ] T036 [US5] Run all 6 quickstart.md scenarios end to end on a real iPhone over HTTPS with Donovan's inventory list and Andrew's review screen live; log any bugs found
- [ ] T037 [US5] Fix any bugs found in T036 that are in Rin's files (`ScannerPage.tsx`, `CameraPermission.tsx`, `ManualBarcodeEntry.tsx`, `ScanSessionList.tsx`, `LocationPicker.tsx`, `ReviewButton.tsx`, `productApi.ts`, `useBarcodeDebounce.ts`); file issues for bugs in other team members' code
- [ ] T038 [US5] Add scanner section to `README.md`: how to open the scanner page, HTTPS requirement and tunnel setup steps, how to use manual barcode fallback, what happens when a product is not found
- [ ] T039 [P] [US5] Run `npm run lint && npm run typecheck` in `frontend/`; fix any errors in Rin's files
- [ ] T040 [US5] Go through `docs/definition-of-done.md` checklist for the scanner feature; confirm all items pass before opening final PR

**Checkpoint**: Quickstart T-6 scenario passes on iPhone; README merged; DoD checklist complete. ✅

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (T-2 Spike)**: Needs Phase 1 done; must complete by Saturday night
- **Phase 3 (T-3)**: Needs T-2 verdict (library chosen)
- **Phase 4 (T-4)**: Needs Phase 3 (session list consumes rows from decode loop)
- **Phase 5 (T-5)**: Needs Phase 4 + agreement with Andrew + riz's backend live
- **Phase 6 (T-6)**: Needs Phase 5 + Donovan's list + Andrew's review screen

### Parallel Opportunities

- T003–T011 (Phase 1 file scaffolds) all in parallel
- T018 (`PermissionDenied`) and T019 (`NoCameraFound`) in parallel within Phase 3
- T022 and T023 (tests) in parallel within Phase 3
- T028 (`ReviewButton`) in parallel with T024–T027 in Phase 4
- T029 and T030 (tests) in parallel within Phase 4
- T039 (lint) in parallel with T036–T038 in Phase 6

---

## Implementation Strategy

### MVP First

1. Phase 1: Scaffold
2. Phase 2: Spike (Saturday) — go/no-go on library
3. Phase 3: Camera + decode + debounce + manual fallback (Sunday)
4. **STOP and VALIDATE on laptop** — does the camera open and decode?
5. Phase 4: Session list + picker (Sunday)
6. Phase 5: Handoff + real endpoint (Sunday night)
7. Phase 6: iPhone test + README + DoD (Monday/Tuesday)

### Given Tuesday deadline

**Cut order at Monday feature freeze**: T036–T040 are last. If behind, cut the README (T038) and file it as a follow-up issue — the core scanner still ships.

---

## Notes

- All test names MUST start with the graded task ID: `US-3.2-T-3`, `US-3.2-T-4`, etc.
- `getUserMedia` cannot run in jsdom — mock it in every test
- Do NOT modify `frontend/src/components/ui/` (generated)
- Do NOT call `navigator.vibrate` anywhere in this feature
- Commit task file alone first on each `task/US-3.2-T-X` branch before writing any code
