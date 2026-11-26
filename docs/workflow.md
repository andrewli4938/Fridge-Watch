# How we work: stories, tasks, and specs

**Every task is graded from its task file and its git history**, per the CSE 115A Sprint Task
Specifications. Each of us owns **two tasks per sprint**. Commands for each step are in
[CONTRIBUTING.md](../CONTRIBUTING.md).

## IDs

Stories are numbered in release-plan order. A task ID is `US-<story>-T-<n>`, it is used once
ever, and it names the task file, the branch, both tags, the test names and the PR title.

| Story | Release plan | Sprint |
|---|---|---|
| US-1 | 1.1 Register, log in, and log out | 1 |
| US-2 | 1.2 Manually add food items | 1 |
| US-3 | 1.3 View saved inventory | 1 |
| US-4 | 2.1 Edit and remove inventory items | 2 |
| US-5 | 2.2 Search, sort, and filter inventory | 2 |
| US-6 | 2.3 Expiration statuses and dashboard alerts | 2 |
| US-7 | 2.4 Review and confirm inventory entries | 2 |
| US-8 | 3.1 Calculate effective expiration dates | 3 |
| US-9 | 3.2 Scan multiple products | 3 |
| US-10 | 4.1 Create a refrigerator | 4 (backlog) |
| US-11 | 4.2 Invitation links and joining | 4 (backlog) |
| US-12 | 4.3 View and manage shared inventory | 4 (backlog) |
| US-13 | 4.4 Leave a refrigerator | 4 (backlog) |
| US-14 | 4.5 Use FridgeWatch anywhere | 4 |
| US-15 | 4.6 Organize items by location and category | 4 |
| US-16 | 4.7 Welcome page and redesign | 4 |

Already used, don't reuse: `US-1-T-1` (login page), `US-1-T-2` (logout), `US-2-T-1` (delete
button), `US-2-T-2` (add-item form), `US-3-T-1` (warnings banner). To claim the next free ID,
create the Task issue for it on the board.

## Issues

| Form | What it is | Title | Closed by |
|---|---|---|---|
| User story | One release-plan story. Parent of its tasks. | `US-4: Edit and remove inventory items` | Hand, once its tasks are done and its scenarios pass in the app |
| Task | The board card for one graded task (2 hours or more, one owner, observable behavior). A thin pointer: ID, sprint, estimate, one-line summary, link to the task file. A sub-issue of its story. | `US-4-T-1: Save edits to an item with PATCH /items/{id}` | Its PR's `Closes #N` |
| Bug | Something broken. | `Bug: delete shows success on 404` | Its PR's `Closes #N` |

Setup work that a user can't observe (database wiring, a test harness) isn't a graded task. Fold
it into the first task that needs it, or do it as an ungraded `Chore:` task.

## A task from start to finish

```mermaid
flowchart LR
    I[Task issue<br/>claims the ID] --> F[Task file alone<br/>first commit]
    F -- tag ID-base --> C[Code + tests<br/>same branch]
    C -- PR: Closes #issue --> M[Merge commit<br/>on main]
    M -- tag ID-done --> R[Add PR in<br/>Repo Metrics]
```

1. **Create the Task issue** with the ID, sprint, estimate and a one-line summary. It's the Scrum
   card and claims the ID. The real content goes only in the task file, never copied into the issue.
2. **Write the task file.** Copy [task-template.md](task-template.md) to
   `docs/tasks/sprint-<N>/<ID>.md`. Keep the front matter and headings exactly as they are.
3. **Branch and commit the file alone.** `git switch -c task/<ID>` from an up-to-date `main`,
   then `git add` only that file and commit `"<ID>: task spec"`. Run `git status` first.
4. **Tag and push before any code.** `git tag <ID>-base`, then
   `git push origin task/<ID> <ID>-base`. Never rebase, amend or force-push this branch.
   Paste the task file's link into the issue's **Task file** field.
5. **Implement.** Code and tests on the same branch. Every acceptance criterion gets at least one
   test whose name starts with the ID, e.g. `test_US_1_T_3_rejects_duplicate_email` or
   `it('US-1-T-3 shows the error', ...)`. Backend tests go in `backend/tests/`, frontend tests
   are `*.test.tsx`.
6. **Open the PR from your own account**, titled `<ID>: <title>`, with `Closes #<issue>`. Inside
   `docs/tasks/` it changes only your task file. Before merging, check that
   `git log --oneline --reverse origin/main..` shows the spec commit first.
7. **Merge with a merge commit**, not squash or rebase, once a teammate approves and all tests pass.
8. **Tag the merge commit** with `<ID>-done`, push the tag, then add the PR in the
   [Repo Metrics app](https://cse115a-repo-metrics-production.up.railway.app/cse115a).

To bring `main` into a task branch, use `git merge origin/main`, never `git rebase`.

## How Spec Kit drives it

Spec Kit designs the **story** and writes the small steps an agent implements. **People** split the
story into graded tasks, in sprint planning, on the board. A task file is one of those slices.

| | Story spec | Task file |
|---|---|---|
| Where | `specs/NNN-name/` | `docs/tasks/sprint-N/<ID>.md` |
| How many | One per story | One per graded slice |
| Who decides it | Spec Kit + the story's team | The team in sprint planning; written by its owner |
| Graded | No | Yes |
| Holds | Scenarios, data model, contract (`spec.md`, `plan.md`), agent steps (`tasks.md`) | One slice's specs and pass/fail criteria, and which `tasks.md` steps it covers |
| Merged | With the first task PR that uses it, after that task's `-base` commit (or in its own PR with `Refs #<story>`) | As the first commit of its task PR |

```mermaid
flowchart LR
    S[Story issue] -- /speckit-specify, /speckit-plan --> D[spec.md, plan.md<br/>shared design]
    D -- sprint planning, by people --> B[Task issues on the board<br/>one per slice, one owner]
    D -- /speckit-tasks --> T[tasks.md<br/>small agent steps]
    B -- /task-file ID --> F[docs/tasks/sprint-N/ID.md]
    T -. names the steps it covers .-> F
    F -- /speckit-implement T-items only --> C[code + tests<br/>on task/ID]
```

1. **Specify and plan the story** (`/speckit-specify` with the story issue, then `/speckit-plan`).
   Run `/speckit-tasks` too: its `tasks.md` is a checklist for `/speckit-implement`, never a
   source of issues.
2. **Slice the story in sprint planning.** Read `spec.md` and `plan.md` together and agree on
   the graded tasks: 2+ hours, one owner, observable behavior, fits in 2-3 days. Each owner
   creates the thin Task issue on the board, which claims the ID.
3. **Each owner writes their task file.** `/task-file <ID>` drafts it from the spec once you tell
   it what the slice covers. The file names the `tasks.md` steps it covers. Commit it alone and
   tag `-base` (steps 2-4 above).
4. **`/speckit-implement T010-T014 only`** builds that slice. Always pass the step IDs, or it does
   the whole list.

A one-off task or bug with no shared design can skip Spec Kit and start straight from the task file.

## Rules of thumb

- Changes to `docs/api-contract.md` or the database go in their own PR first. Tell the group chat.
- A reorganization of earlier tasks' files is its own ungraded PR, so a task PR stays one task.
- If `git push` says a tag already exists, someone has that ID. Pick a new one.
- When an agent creates an issue for you, tell it to use the headings from
  `.github/ISSUE_TEMPLATE/` and add the `type:` label.
