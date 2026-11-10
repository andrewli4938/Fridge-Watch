<!--
Copy everything below this comment to docs/tasks/sprint-<N>/<TASK-ID>.md, for example
docs/tasks/sprint-3/US-1-T-3.md. Keep the front matter, the headings and their order exactly:
the course's Repo Metrics app reads these files automatically. Delete this comment.
-->
---
id: US-<story>-T-<n>
story: US-<story>
sprint: <N>
assignee: <First L.>
estimate_hours: <2 or more>
---

# <Verb + specific result, e.g. "Reject a duplicate email on registration">

## Description
Serves US-<story> (<story name>). What this slice does in one or two sentences. Out of scope: <what a reader might assume is included but isn't, with the task IDs that cover it>.

## Specs
- <Input → output, e.g. `POST /auth/register` with `{"email": "a@b.com", "password": "..."}` returns 201 and `{"id": 1, "email": "a@b.com"}`.>
- <States and edge cases: empty input, duplicates, wrong owner, network failure.>
- <Name every endpoint, function, file and UI element the tests touch.>

## Requirements
- <Constraints: data rules, auth, code that must stay intact, libraries to use or avoid.>
- Match `docs/api-contract.md`.
- No new runtime dependencies.
- Existing tests keep passing.

## Acceptance criteria
1. <One pass/fail outcome a reviewer can check. Each one gets at least one test whose name starts with the task ID.>
2. <...>
