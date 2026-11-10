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
| US-10 | 4.1 Create a refrigerator | 4 |
| US-11 | 4.2 Invitation links and joining | 4 |
| US-12 | 4.3 View and manage shared inventory | 4 |
| US-13 | 4.4 Leave a refrigerator | 4 |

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

## Where Spec Kit fits

Spec Kit is optional and works at the **story** level. For a story with several tasks, a
`specs/NNN-name/` folder (`/speckit-specify`, `/speckit-plan`, `/speckit-tasks`) helps the team
agree on the design and split the work. Merge it in its own PR with `Refs #<story>`.

Then each graded slice still needs its own task file under `docs/tasks/`, written before its
code. `tasks.md` items are usually too small to be graded tasks on their own (under 2 hours, or
not observable), so group several of them into one task. To have an agent implement a slice,
pass the IDs: `/speckit-implement T010–T014 only`.

## Rules of thumb

- Changes to `docs/api-contract.md` or the database go in their own PR first. Tell the group chat.
- A reorganization of earlier tasks' files is its own ungraded PR, so a task PR stays one task.
- If `git push` says a tag already exists, someone has that ID. Pick a new one.
- When an agent creates an issue for you, tell it to use the headings from
  `.github/ISSUE_TEMPLATE/` and add the `type:` label.
