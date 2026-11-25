# Research: Save Reviewed Rows (US-7-T-2)

## R1. Where the save request is made

- **Decision**: `createItemsBatch(items, { token })` in `api.ts`; `ReviewPage` receives `onSave(items) => Promise<void>` from `App`, which calls it and updates `items`.
- **Rationale**: Mirrors `createItem` + `onAddFood`: API code in one place, pages stay testable with a fake callback, and `App` already owns the token and the item list.
- **Alternatives considered**: Calling `fetch` in `ReviewPage` (needs the token passed down, duplicates error handling).

## R2. When saving is blocked, and what it says

- **Decision**: `saveBlocker(rows)` returns `null` when saving is allowed, or the message to show: blank names first ("Give every row a name before saving."), then shelf life ("Fix the shelf life on every row before saving."). `Save all` is disabled whenever it is not null.
- **Rationale**: One pure function decides both "disabled?" and "why?", so they can't disagree, and it is easy to unit-test. Blank names first because the issue names them.
- **Alternatives considered**: Validating on click and showing errors afterwards (lets the user tap a button that can't work).

## R3. Marking unnamed rows

- **Decision**: A blank-name row's Name input gets `aria-invalid="true"` (red border) while saving is blocked by names.
- **Rationale**: Uses the same invalid styling as shelf life from US-7-T-1; screen readers announce it.
- **Alternatives considered**: A separate badge (the "No date" badge already uses that spot).

## R4. Quantity stepper

- **Decision**: "−" and "+" buttons around the number, labelled "Decrease quantity for row n" / "Increase quantity for row n", disabled at 1 and 99. The number is shown, not typed.
- **Rationale**: Buttons can't produce an invalid value, so no extra validation; the issue asks for a stepper. 99 is a sane cap; the server only requires ≥ 1.
- **Alternatives considered**: `<input type="number">` (allows typing 0, -1, 2.5 and needs more validation).

## R5. Turning rows into the request

- **Decision**: `toBatchItems(rows)` maps each row to `{ name: trimmed, category, food_type, barcode, printed_expiration_date: '' → null, opened_date: '' → null, shelf_life_days: '' → null else Number(text), quantity }`. It drops `id`.
- **Rationale**: Matches the `POST /items` fields plus `quantity` from the contract. It is only called when `saveBlocker` is null, so the shelf-life text is known to be valid.

## R6. Errors

- **Decision**: `createItemsBatch` throws `Error('Please sign in again to save your food.')` on 401, and `Error('Could not save your food. Please try again.')` on any other non-OK status, a network failure, an unexpected body, or a missing `VITE_API_URL`. `ReviewPage` catches the error and shows its message in a `role="alert"` paragraph.
- **Rationale**: Same pattern as `createItem`; one place decides the wording.

## R7. Double submit

- **Decision**: `isSaving` state in `ReviewPage` disables "Save all" and changes its text to "Saving…" until `onSave` settles.
- **Rationale**: Same approach as the login form (US-1-T-10).
