# Contributing to FridgeWatch

Every change follows the same path:

**Issue → Branch → Spec → Code → PR → Review → Merge**

New here? [docs/workflow.md](docs/workflow.md) explains how user stories, tasks and specs fit
together, with a worked example.

The rules behind this are in the [constitution](.specify/memory/constitution.md). Coding
agents follow the same rules through [AGENTS.md](AGENTS.md).

## 1. Start from an issue

- Find your issue on the [Scrum board](https://github.com/users/andrewli4938/projects/1/views/1),
  or create one with **New issue** and pick a template: user story, task, or bug.
- No issue, no branch. If you are about to do work that has no issue (setup, refactors,
  docs), create a task issue titled `Chore: ...` for it first.
- Assign yourself and move the card to **In Progress**.
- IDs come from the release plan: stories are `US-1.1`, tasks under them are `US-1.1-T1`.
  See [docs/workflow.md](docs/workflow.md).

## 2. Create a branch

```bash
git checkout main
git pull
git checkout -b <type>/<issue-number>-<short-description>
```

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

- Merge the spec PR with `Refs #<story>` (not `Closes`) before any code, and put its link in
  the story's **Spec link** field, so reviewers can check the code against it.
- Then group the `tasks.md` items into 2 to 5 task sub-issues, and tell `/speckit-implement`
  which IDs to do, e.g. `/speckit-implement T001–T006 only`.
- Once merged, `spec.md` is the source of truth. Change requirements there, not in the story issue.
- `spec.md` says what and why, never how. Technical choices go in `plan.md`.
- Anything in `contracts/` must agree with `docs/api-contract.md`. If it doesn't, change the
  shared contract in its own PR first.
- `.specify/feature.json` tracks your active feature. It's local and gitignored.
- Tasks and bugs whose issue already lists clear acceptance criteria can skip the spec.

If your tool doesn't have Spec Kit commands, copy `.specify/templates/spec-template.md` into a
new `specs/NNN-name/spec.md` and fill it in by hand.

## 4. Code

- Follow [code style](docs/code-style.md) and the [API contract](docs/api-contract.md).
  Change the contract first, and announce it in the group chat, if your work needs a change.
- Write the tests in [testing.md](docs/testing.md).
- You must be able to explain every line you submit, including code an agent wrote.

## 5. Open a pull request

- Open the PR against `main`. The template asks for the issue link and the Definition of Done.
- The description MUST include `Closes #<issue-number>`. That links the PR to the issue and
  closes the issue on merge. Use `Refs #<issue-number>` for partial work.
- Keep PRs small: one issue per PR.
- Move the card to **In Review** and ask a teammate to review.

## 6. Review and merge

- At least one teammate approves before merging.
- Reviewers check the [Definition of Done](docs/definition-of-done.md), confirm the PR links an
  issue, and confirm the code matches the spec when there is one.
- After merging, delete the branch. The issue closes automatically.
