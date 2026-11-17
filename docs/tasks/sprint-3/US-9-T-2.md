---
id: US-9-T-2
story: US-3.2
sprint: 3
assignee: Rin
estimate_hours: 3
---

# Spike: pick a barcode-decoding library and confirm it works on iPhone Safari

## Description
Serves US-3.2 (Scan Multiple Products). Evaluates candidate barcode-decoding libraries in a browser environment and produces a written yes/no verdict for iPhone Safari by Saturday night. Out of scope: building the full scanner UI (US-3.2-T-3), the scan session list (US-3.2-T-4), and the review-screen handoff (US-3.2-T-5).

## Specs
- Candidates to try: `@zxing/browser` and `html5-qrcode`.
- Do **not** use the native `BarcodeDetector` API — it is not supported on iPhone Safari.
- The spike requires HTTPS; use a temporary tunnel (e.g. ngrok or localtunnel) until the team's HTTPS setup lands.
- Test on a real iPhone running Safari (not a simulator), scanning at least one real product barcode (EAN-13 or UPC-A).
- Record for each library: does it decode successfully on iPhone Safari, yes or no; any friction (install size, permission handling, continuous-decode support).
- If neither library works: the fallback for T-3 is manual barcode entry plus the quick-add list.
- Output: a message in the team group chat by Saturday night stating the chosen library (or fallback decision) and a one-sentence reason.

## Requirements
- No new runtime dependency is added to `package.json` until the spike confirms a winner — the spike itself may use a local or CDN import.
- Do not modify any existing frontend source files; spike code is throwaway.
- No new runtime dependencies without team OK (constitution principle on dependencies).
- Existing tests keep passing.
- Match `docs/api-contract.md` (not applicable — spike produces no shipped code).

## Acceptance criteria
1. At least one of `@zxing/browser` or `html5-qrcode` is tested on a real iPhone running Safari over HTTPS and a decode result (success or failure) is recorded.
2. A written verdict ("library X works on iPhone Safari — yes/no") is posted in the team group chat by Saturday night.
3. If both libraries fail on iPhone Safari, the fallback decision (manual entry + quick-add) is stated explicitly in the same message.
