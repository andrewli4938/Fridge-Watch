# Quickstart: Review Scanned Rows (US-7-T-1)

## Prerequisites

- `cd frontend && npm ci`
- For the manual check: backend running (`uvicorn backend.main:app --reload`) and
  `frontend/.env.local` with `VITE_API_URL=http://localhost:8000`.

## Automated checks

```bash
cd frontend
npx vitest run -t "US-7-T-1"
npm run test && npm run lint && npm run typecheck && npm run build
```

## Manual check

1. `npm run dev`, open http://localhost:5173, sign in.
2. Tap **Scan food** → the scanner opens. **Back to inventory** returns; open it again.
3. Pick location "fridge", enter two barcodes by hand (one known, one unknown such as `0000000000000`), and tap **Add item manually** once.
4. Tap **Review** → the review table shows 3 rows in scan order, all marked "No date"; the known product's name and food type are filled, the unknown one's name is blank.
5. Edit a name, change a location and a food type → only that row changes.
6. Give row 1 a printed date → its "No date" flag goes and it moves below the other two. Clear the date → it moves back up.
7. Type `2.5` in a shelf life → the field is marked invalid with a message; `5` is accepted.
8. Remove rows until none are left → "Nothing to review." **Back to inventory** returns to the inventory.
9. Phone width (DevTools 375 px): the table scrolls sideways inside its box; the page itself does not.
