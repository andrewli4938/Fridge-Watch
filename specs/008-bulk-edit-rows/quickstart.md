# Quickstart: Bulk Edit Selected Rows (US-7-T-3)

## Automated checks

```bash
cd frontend
npx vitest run -t "US-7-T-3"
npm run test && npm run lint && npm run typecheck && npm run build
```

## Manual check

1. Sign in → **Scan food** → add three items → **Review**.
2. No bar is shown. Tick rows 1 and 3 → bar says "2 selected".
3. **Set location** freezer → **Apply location** → rows 1 and 3 show freezer; row 2 unchanged.
4. **Set food type** None → **Apply food type** → both lose their food type.
5. **Set opened date** today → **Apply opened date** → both lose "No date", move below row 2, and stay ticked.
6. Remove one selected row → "1 selected". **Clear selection** → bar gone.
7. **Select all** → "2 selected"; untick → bar gone.
8. **Save all** → the inventory shows the bulk-applied values.
9. At 375 px the bar wraps onto several lines without sideways page scroll.
