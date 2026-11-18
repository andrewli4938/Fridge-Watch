# Contributing to FridgeWatch

Every change follows the same path:

**Issue → Task file (first commit, tagged) → Code + tests → PR → Review → Merge (tagged)**

This follows the CSE 115A Sprint Task Specifications: each of us owns two graded tasks per
sprint. [docs/workflow.md](docs/workflow.md) has the story numbers, the ID rules, and the steps
in order.

The rules behind this are in the [constitution](.specify/memory/constitution.md). Coding
agents follow the same rules through [AGENTS.md](AGENTS.md).

## 1. Start from an issue

- Find your issue on the [Scrum board](https://github.com/users/andrewli4938/projects/1/views/1),
  or create one with **New issue** and pick a template: user story, task, or bug.
- No issue, no branch. If you are about to do work that has no issue (setup, refactors,
  docs), create a task issue titled `Chore: ...` for it first.
- A task ID is `US-<story>-T-<n>` and is used once, ever (story numbers are in
  [docs/workflow.md](docs/workflow.md)). Creating the Task issue claims the ID.
- You are the only assignee on your task. Move the card to **In Progress**.

## 2. Create a branch

Graded tasks use `task/<task ID>` and start with the task file alone:

```bash
git switch main && git pull
git switch -c task/US-1-T-3
cp docs/task-template.md docs/tasks/sprint-3/US-1-T-3.md   # then fill it in
git status                                                  # only the task file staged
git add docs/tasks/sprint-3/US-1-T-3.md
git commit -m "US-1-T-3: task spec"
git tag US-1-T-3-base
git push origin task/US-1-T-3 US-1-T-3-base
```

Never rebase, amend or force-push a task branch. To pick up `main`, run
`git fetch origin && git merge origin/main`.

Everything else (specs, chores, bugs) uses `<type>/<issue-number>-<short-description>`:

| Type | Use for | Example |
|---|---|---|
| `feat` | new behavior | `feat/23-login-api` |
| `fix` | bug fix | `fix/31-null-expiration-status` |
| `chore` | setup, tooling, refactors | `chore/40-add-pytest` |
| `docs` | documentation only | `docs/42-update-readme` |

## 3. Write the spec (user stories)

User stories are built with [GitHub Spec Kit](https://github.com/github/spec-kit). The commands
are already in the repo in `.claude/skills/`, so you don't need to install anything to use them.
One copy serves every tool we use: Claude Code reads that folder, Cursor reads it for
compatibility, and GitHub Copilot in VS Code reads it in local Agent mode.

You only need the `specify` CLI to upgrade Spec Kit or add another agent's commands. Install it
with [uv](https://docs.astral.sh/uv/):

```bash
uv tool install specify-cli --from git+https://github.com/github/spec-kit.git
specify integration list        # see installed integrations
specify integration upgrade     # refresh the generated commands and templates
```

| Step | Command | Output |
|---|---|---|
| 1. Specify | `/speckit-specify` + paste the user story issue | `specs/NNN-name/spec.md` |
| 2. Clarify (optional) | `/speckit-clarify` | open questions resolved in `spec.md` |
| 3. Plan | `/speckit-plan` + stack and constraints | `plan.md`, `research.md`, `data-model.md`, `contracts/` |
| 4. Tasks | `/speckit-tasks` | `tasks.md`, each task with a done check |
| 5. Analyze (optional) | `/speckit-analyze` | consistency report across spec, plan and tasks |
| 6. Implement | `/speckit-implement <task IDs>`, or code it yourself from `tasks.md` | code and tests |

- Commit the spec on the first task branch that uses it, after that task's `-base` commit, or in
  its own PR with `Refs #<story>` (not `Closes`). Put its link in the story's **Spec link** field
  so reviewers can check the code against it.
- `tasks.md` is a checklist for `/speckit-implement`, not a list of issues. In sprint planning the
  team splits the story into graded tasks (2+ hours, one owner). Each owner creates the Task issue,
  runs `/task-file <ID>` to draft `docs/tasks/sprint-N/<ID>.md`, commits it alone (section 2),
  then runs `/speckit-implement <T-items> only`.
- Once merged, `spec.md` is the source of truth. Change requirements there, not in the story issue.
- `spec.md` says what and why, never how. Technical choices go in `plan.md`.
- Anything in `contracts/` must agree with `docs/api-contract.md`. If it doesn't, change the
  shared contract in its own PR first.
- `.specify/feature.json` tracks your active feature. It's local and gitignored.
- One-off tasks and bugs with no shared design can skip Spec Kit and start from the task file.

If your tool doesn't have Spec Kit commands, copy `.specify/templates/spec-template.md` into a
new `specs/NNN-name/spec.md` and fill it in by hand.

## 4. Code

- Follow [code style](docs/code-style.md) and the [API contract](docs/api-contract.md).
  Change the contract first, and announce it in the group chat, if your work needs a change.
- Write the tests in [testing.md](docs/testing.md).
- You must be able to explain every line you submit, including code an agent wrote.

## 5. Open a pull request

- Open the PR against `main` from your own account. A task PR is titled `<task ID>: <title>`
  and, inside `docs/tasks/`, changes only its own task file.
- The description MUST include `Closes #<issue-number>`. That links the PR to the issue and
  closes the issue on merge. Use `Refs #<issue-number>` for partial work.
- Keep PRs small: one issue per PR.
- Move the card to **In Review** and ask a teammate to review.

## 6. Review and merge

- At least one teammate approves before merging.
- Reviewers check the [Definition of Done](docs/definition-of-done.md), confirm the PR links an
  issue, and confirm the code matches the spec when there is one.
- Merge with **Create a merge commit**, never squash or rebase, so the `-done` tag lands on a
  merge commit. Before merging a task, `git log --oneline --reverse origin/main..` must show the
  task spec commit first.
- After merging a task, tag the merge commit and push it, then add the PR in the
  [Repo Metrics app](https://cse115a-repo-metrics-production.up.railway.app/cse115a):

  ```bash
  git fetch origin
  git tag US-1-T-3-done <merge commit sha>
  git push origin US-1-T-3-done
  ```
- Delete the branch afterwards. The issue closes automatically.
