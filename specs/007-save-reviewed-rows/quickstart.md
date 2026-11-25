# Quickstart: Save Reviewed Rows (US-7-T-2)

## Prerequisites

Backend running with a signed-in user (see `specs/006-review-scanned-rows/quickstart.md`).

## Automated checks

```bash
cd frontend
npx vitest run -t "US-7-T-2"
npm run test && npm run lint && npm run typecheck && npm run build
```

## Manual check

1. Sign in, tap **Scan food**, add one known barcode and one blank row, tap **Review**.
2. The blank row's name is marked invalid and **Save all** is disabled with "Give every row a name before saving."
3. Name it. Type `2.5` as a shelf life → "Fix the shelf life on every row before saving."; change it to `5`.
4. Give the first row a printed date and set its quantity to 3 (− disabled at 1, + up to 99).
5. Tap **Save all** → the inventory shows 3 copies of the first item with its date and status, plus the second.
6. In the network tab: one `POST /items/batch` with `Authorization: Bearer …` and `quantity: 3`.
7. Stop the backend, review again, tap **Save all** → "Could not save your food. Please try again.", all edits still there.
