---
name: task-file
description: Draft a CSE 115A graded task file docs/tasks/sprint-N/<task ID>.md for a slice the team already agreed on, using the story's Spec Kit spec when there is one. Use when someone says /task-file US-N-T-M or asks for a task file.
---

# Draft a graded task file

The course grades each task from `docs/tasks/sprint-<N>/<task ID>.md`. Its front matter, headings and their order must match `docs/task-template.md` exactly, because the course app reads the file automatically.

## Input

A task ID such as `US-2-T-3`, the slice's title or a sentence on what it covers, and optionally the sprint. The slice is decided by the team in sprint planning: never invent one, and never pick owners or split stories yourself. If the user gave no ID, ask for one and remind them to claim it by creating the Task issue on the board first.

## Steps

1. **Find the source.** Find the story's spec folder in `specs/` (ask if unclear) and read `spec.md`, `plan.md` and `contracts/` for the parts this slice covers. In its `tasks.md`, identify the steps that belong to this slice and confirm the list with the user. With no spec, use what the user describes, and ask for anything the five fields need that you can't infer.
2. **Check the ID is free.** Run `git fetch --tags origin` and `ls docs/tasks/*/`. If `<ID>-base` exists or a file with this ID exists, stop and say so: IDs are used once, ever.
3. **Write the file** at `docs/tasks/sprint-<N>/<ID>.md` using `docs/task-template.md` (without its leading comment):
   - Front matter: `id`, `story` (`US-<N>`), `sprint` (matches the folder), `assignee` (ask if unknown), `estimate_hours` (2 or more).
   - **Title**: a verb and a specific, observable result. Same as the Task issue title.
   - **Description**: which story it serves, what the slice does, and what is out of scope (name the other task IDs that cover it). If it came from a spec, add one line: `Spec: specs/NNN-name/ (tasks.md T010–T014)`.
   - **Specs**: observable behavior only: inputs, outputs, status codes, UI text, states, edge cases. Name every endpoint, function, file and UI element a test will touch. Take shapes from `docs/api-contract.md` and the spec's contracts. No implementation steps.
   - **Requirements**: real constraints (data rules, auth, code that must stay intact, libraries to use or avoid). Always include: match `docs/api-contract.md`, no new runtime dependencies without team OK, existing tests keep passing.
   - **Acceptance criteria**: a numbered pass/fail list, one checkable outcome each. Every item must be testable by an automated test.
4. **Don't copy content between fields**, and don't paste the T-item checklist in. The grader penalizes copied fields and specs that describe implementation.
5. **Show the user the file and the commit steps.** Don't commit for them unless asked. If asked, the commit must contain only this file:
   ```bash
   git switch -c task/<ID>            # from an up-to-date main
   git add docs/tasks/sprint-<N>/<ID>.md
   git status                         # only the task file staged
   git commit -m "<ID>: task spec"
   git tag <ID>-base
   git push origin task/<ID> <ID>-base
   ```
   Never amend, rebase or force-push after tagging.
6. **Then suggest the tests**: one per acceptance criterion, each name starting with the ID (`test_US_2_T_3_...` in pytest, `it('US-2-T-3 ...')` in Vitest), written to fail without the implementation. After that, `/speckit-implement <T-items> only`.
