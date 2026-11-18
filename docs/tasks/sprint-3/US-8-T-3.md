---
id: US-8-T-3
story: US-8
sprint: 3
assignee: Donovan Thomas
estimate_hours: 4
---

# Mark inventory items opened and refresh expiration dates

## Description
Serves US-8 (Calculate effective expiration dates), tracked by [issue #77](https://github.com/andrewli4938/Fridge-Watch/issues/77). Add a per-item Mark as opened action to the existing Fridge and Unknown inventory sections and display the updated expiration date and status returned by the backend. Out of scope: backend expiration calculations (US-8-T-1), the PATCH endpoint (US-8-T-2), manual-entry and scanner navigation changes (US-9-T-7), authentication, and database changes.

## Specs
- Follow Donovan's assignment in `docs/planning/sprint3-plan.txt` and the item contract in `docs/api-contract.md`. This is a standalone frontend slice; it does not implement the scanner steps in `specs/003-scan-multiple-products/tasks.md`.
- Preserve the existing Fridge, Freezer, and Unknown grouping, each item's own effective expiration date/status, category counts, delete action, and dashboard warnings.
- In connected mode, each Fridge and Unknown item exposes a button labeled `Mark as opened`. Freezer items do not expose this action because freezer expiration ignores the opened date.
- Add `markItemOpened` to `frontend/src/api.ts`. Send `PATCH /items/{id}` using `VITE_API_URL`, a JSON content type, and `{"opened_date":"YYYY-MM-DD"}`. Use today's local calendar date, including near midnight when the UTC date differs. Do not send an expiration date or change the item's shelf-life value.
- The current API contract requires Authorization: Bearer <access_token> for every item request. Pass the authenticated session token to markItemOpened and include that header; do not introduce a separate token store, bypass authentication, or change login/logout behavior. Integration dependency: as of origin/main commit 851e9e2, App still uses placeholder login and has no session token. Resolve the dependency with the authentication owner before implementing the connected UI; do not ship a tokenless PATCH path. A 401 must surface a sign-in message without changing the item.
- On a successful response, use a functional state update to replace only the matching item still present in application state with the returned Item. A late PATCH response must not restore an item deleted while the request was pending or discard other items added in the meantime. Display its returned `opened_date`, `effective_expiration_date`, and `status`; dashboard counts update from the same state. Do not duplicate backend expiration calculations in TypeScript.
- While an item's request is pending, disable its action to prevent duplicate submissions. On a non-success HTTP response or network failure, show an accessible error near that item, keep its prior data, and allow retry.
- The Sprint 3 overview mentions an expiration-source explanation, prepared-date editing, and manual overrides, but these are not in Donovan's specific assignment and the current contract has no corresponding fields. Do not invent fields or infer the calculation source; any such expansion needs a separate team decision and contract update.
- Display `No date` when the effective expiration date is null. Preserve the returned `unknown` status rather than inventing an expiration date.
- In frontend-only preview mode, do not send PATCH requests or simulate backend date calculations; keep the action unavailable with an explanation that a backend connection is required.
- Planned implementation files: `frontend/src/App.tsx`, `frontend/src/api.ts`, `frontend/src/components/MarkAsOpenedButton.tsx` (new), `frontend/src/components/InventoryRow.tsx`, and `frontend/src/components/CategorySection.tsx` (action-column layout if needed). Update `README.md` with this feature's usage.
- Planned automated test files: `frontend/src/App.test.tsx`, `frontend/src/components/MarkAsOpenedButton.test.tsx`, and `frontend/src/components/InventoryRow.test.tsx`. Exercise the API utility through the UI using mocked fetch responses and a controlled clock. Add happy-path and date-boundary coverage for any extracted pure date helper within the listed files.

## Requirements
- Match `docs/api-contract.md`; no endpoint, database, or contract changes.
- Use existing React, Vitest, and React Testing Library dependencies. No new runtime dependencies.
- Follow `docs/code-style.md`; keep components small and use named exports and typed props.
- Do not edit generated components in `frontend/src/components/ui/` or teammates' backend code.
- Existing tests keep passing. Run frontend tests, lint, typecheck, and build, plus manually verify desktop/mobile layout and a real PATCH request before marking the task done. Cover all three storage sections, independent per-item dates/statuses, empty sections, collapse controls, warnings, and deletion as regression checks. Verify that the additional action fits at phone widths without hiding the date or delete control.
- Every acceptance criterion below gets at least one automated test whose name starts with `US-8-T-3`. Each must fail without the relevant implementation; existing grouping alone is regression coverage, not newly implemented work.
- Before creating the task branch, ensure issue #77 is on the Scrum board and linked to its parent story when available. Coordinate edits to shared frontend files with their active owners; this document does not authorize overwriting another task.
- Before implementation, commit this file alone at `docs/tasks/sprint-3/US-8-T-3.md` on `task/US-8-T-3` and tag the commit `US-8-T-3-base`. Follow `docs/workflow.md`; the task PR closes #77.

## Acceptance criteria
1. In connected mode, Fridge and Unknown rows offer Mark as opened, while Freezer rows do not; existing row deletion remains available.
2. Clicking Mark as opened sends exactly one PATCH to the selected item's endpoint with the authenticated session bearer token and today's local date as `opened_date`, including when the local day differs from UTC, without sending calculated fields or altering shelf life.
3. After a successful PATCH, only the selected item's opened date, expiration date, and status update from the response, and dashboard warnings reflect its new status without reloading the page. A late response neither restores an item already deleted nor removes another newly added item.
4. While the PATCH is pending, repeated clicks cannot submit duplicate requests; the action becomes usable after completion.
5. HTTP and network failures show an accessible error, preserve existing item data, and allow a successful retry. A 401 displays a sign-in message without changing the item.
6. An item whose response has a null effective expiration date displays No date and the unknown status.
7. In preview mode, marking items opened is unavailable with an explanatory message and causes no PATCH request.
