---
id: US-9-T-6
story: US-3.2
sprint: 3
assignee: Rin
estimate_hours: 3
---

# End-to-end iPhone test with the review screen and write the scanner README section

## Description
Serves US-3.2 (Scan Multiple Products). Runs the full scan-to-save flow end to end on iPhone Safari with Andrew (US-2.4): scan several products, fix them on the review screen, tap Save all, and confirm items appear in the inventory list with effective dates. Fixes any bugs found in Rin's own code (scanner, session list, location picker, handoff). Adds the scanner section to the README. Out of scope: fixing bugs in other team members' pieces, building any new features.

## Specs
- **End-to-end flow to test on iPhone Safari**:
  1. Open the scanner page over HTTPS.
  2. Scan at least three different products.
  3. Confirm each row appears in the session list with the correct name (or blank for unknowns).
  4. Tap "Review" — Andrew's review screen opens with all rows pre-filled.
  5. Edit at least one name and one location on the review screen.
  6. Tap "Save all" — items appear in the inventory list with effective expiration dates and correct status labels.
- **Bug scope**: only fix code owned by Rin (scanner screen, session list, location picker, handoff). Log bugs in other pieces as issues for their owners.
- **README section** (add to `README.md` under a new `## Scanner` heading):
  - How to open the scanner in the app.
  - HTTPS requirement for phone testing and how to set up the tunnel used in the sprint.
  - How to use the manual barcode fallback when the camera is unavailable.
  - What to do if a product is not found (blank name row, type a name).
- **Definition of done** (`docs/definition-of-done.md`): all checklist items must pass for Rin's scanner piece before the PR is opened.

## Requirements
- Test must be run on a real iPhone running Safari, not a simulator.
- HTTPS is required; use the same tunnel approach as US-3.2-T-2 or the team's deployed environment.
- Do not modify code owned by other team members; file issues instead.
- README additions must be in plain English, no implementation detail.
- Match `docs/api-contract.md` — no contract changes in this task.
- Existing tests keep passing.

## Acceptance criteria
1. The full scan → review → save flow completes on iPhone Safari without a crash or unhandled error: items scanned appear in the inventory list with effective expiration dates after Save all.
2. Any bug found in Rin's scanner code during the test is fixed before the PR is opened (or explicitly cut and filed as an issue if beyond scope of the Monday freeze).
3. The `README.md` scanner section is merged, covering: how to open the scanner, the HTTPS requirement and tunnel setup, the manual fallback, and what happens when a product is not found.
