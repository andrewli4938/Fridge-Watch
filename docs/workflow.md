# How we work: stories, tasks, and specs

Every piece of work starts as a GitHub issue. A **user story** issue describes what the user gets.
Its owner turns it into a **spec** with Spec Kit, and the spec's task list becomes **task**
sub-issues under the story. Each task is one branch and one PR that says `Closes #<task>`. When
every task under a story is closed, we check the story against the running app and close it.

**No issue, no branch, no PR.** For the step-by-step commands, see [CONTRIBUTING.md](../CONTRIBUTING.md).

## The three issue types

On GitHub, click **Issues → New issue** and pick one of three forms. Blank issues are turned off.

| Type | What it is | Title format | Who writes it | Closed by |
|---|---|---|---|---|
| User story | One user-visible feature from the release plan. Says *what* and *why*, never *how*. | `US-2.1: Edit and remove inventory items` | Story owner, from [`docs/planning/`](planning/) | Hand, after every task is done and the scenarios pass |
| Task | One PR-sized piece of a story, about 1 to 6 hours. Says exactly what to build. | `US-2.1-T2: Add PATCH /items/{id}` | Whoever plans the story, from its `tasks.md` | Its PR's `Closes #N` |
| Bug | Something that worked, or that a spec promised, is broken. | `Bug: delete shows success on 404` | Anyone | Its PR's `Closes #N` |

IDs come from the release plan: story 2.1 is `US-2.1`, and its tasks are `US-2.1-T1`,
`US-2.1-T2`, and so on. Each form adds a `type:` label and puts the issue on the Scrum board.
The forms live in [`.github/ISSUE_TEMPLATE/`](../.github/ISSUE_TEMPLATE/).

## How stories and tasks relate in GitHub

A story is the parent and its tasks are **sub-issues** under it. On a story, click
**Create sub-issue → Task**, or attach an existing task with **Add existing issue**.

- **One story, many tasks.** A story usually has 2 to 5 tasks, split by area (backend endpoint,
  frontend form, and so on), so two people can work in parallel.
- **One task, one PR.** The task is assigned to whoever does it. They branch as
  `<type>/<issue#>-<short-name>` (for example `feat/31-patch-items`), and the PR description
  starts with `Closes #31`.
- **Tasks close themselves.** Merging the PR closes the task. Nobody closes tasks by hand.
- **Stories close by hand.** GitHub won't close a parent when its sub-issues finish, but the
  story shows a progress bar ("3 of 4"). At 100%, the story owner runs the story's acceptance
  scenarios against the app and closes it. That's what we demo at Sprint Review.
- **Bugs** follow the same rules as tasks. They can sit under the story they break, or stand alone.
- **Setup or chore work** with no story (repo tooling, README) still gets a Task issue, so it
  still shows up on the board.

## How this fits Spec Driven Development

Issues track **who is doing what**. Specs record **what we agreed to build**. The story issue is
the input to the spec, and the spec's task list is the source of the task issues.

```mermaid
flowchart LR
    subgraph GitHub
        S[User story issue<br/>US-1.1, scenarios, FRs]
        T[Task sub-issues<br/>US-1.1-T1 to T4]
        P[Pull requests<br/>Closes #task]
    end
    subgraph Repo["In the repo: specs/NNN-name/"]
        SP[spec.md<br/>what and why]
        PL[plan.md<br/>how: files, endpoints]
        TK[tasks.md<br/>PR-sized steps]
    end
    S -- /speckit-specify --> SP
    SP -- /speckit-plan --> PL
    PL -- /speckit-tasks --> TK
    TK -- each task becomes a sub-issue --> T
    T -- one PR each --> P
    P -. all tasks closed: check scenarios, close story .-> S
```

The story issue goes into `/speckit-specify`. The spec's tasks come back to GitHub as
sub-issues, and the spec's link goes in the story's **Spec link** field.

| Spec Kit step | Command | Writes | Tied to the issue by |
|---|---|---|---|
| Specify | `/speckit-specify` + paste the story issue | `spec.md`: user story, scenarios, requirements | The story form has the same sections, so little is left to guess |
| Clarify (optional) | `/speckit-clarify` | Answers to open questions, in `spec.md` | The story's **Open questions** field |
| Plan | `/speckit-plan` | `plan.md`, `data-model.md`, `contracts/` | Must match [`docs/api-contract.md`](api-contract.md) |
| Tasks | `/speckit-tasks` | `tasks.md` | Each task becomes a Task sub-issue |
| Implement | `/speckit-implement`, or by hand | Code and tests | One PR per task, `Closes #N` |

The spec says what and why; `plan.md` says how. Task issues carry the how too: files,
endpoints, status codes.

## Walkthrough: US-1.1 Register, log in, and log out

1. **Story issue.** `US-1.1: Register, log in, and log out` exists with its user story,
   Given/When/Then scenarios ("Given an account exists for an email, When I register with it,
   Then I see 'An account with this email already exists.'"), FR-001 to FR-006, and open
   questions such as token lifetime.
2. **Branch for the spec.** The owner branches `docs/<story#>-auth-spec` and runs
   `/speckit-specify`, pasting in the story issue. That produces `specs/002-user-auth/spec.md`.
3. **Clarify.** `/speckit-clarify` asks about the open questions. The team decides on a 24-hour
   token, and the answer goes into the spec.
4. **Plan.** `/speckit-plan` writes `plan.md` and `contracts/`, covering password hashing, a JWT,
   `backend/routers/auth.py`, and the 201/409/401 responses. Anything that changes
   `docs/api-contract.md` goes in its own PR first and is announced in the group chat.
5. **Tasks.** `/speckit-tasks` writes `tasks.md`. Each task in it becomes a Task sub-issue:
    - `US-1.1-T1: Add users table and POST /auth/register` (backend)
    - `US-1.1-T2: Add POST /auth/login and token-based get_current_user_id` (backend)
    - `US-1.1-T3: Wire login page to POST /auth/login` (frontend)
    - `US-1.1-T4: Register page and log-out button` (frontend)
6. **Spec PR.** The spec folder is merged first, and its link goes in the story's **Spec link**
   field. Reviewers then check code PRs against it.
7. **Build.** Each assignee branches `feat/<task#>-...`, codes the task (by hand or with
   `/speckit-implement`), and opens a PR with `Closes #<task#>`. One teammate reviews against
   the task's acceptance criteria and the spec.
8. **Close the story.** When the progress bar hits 4 of 4, the owner walks through the six
   scenarios in the running app and closes US-1.1.

## Rules of thumb

- A task bigger than about 6 hours, or touching both backend and frontend, should be split.
- If you notice work that has no issue, make the issue first, even if it's two lines.
- Small tasks and bugs whose issue already has clear acceptance criteria can skip the spec.
- Agents (Claude, Cursor, Copilot) create issues through the API and skip the form. When you ask
  an agent to make an issue, tell it to use the headings from `.github/ISSUE_TEMPLATE/` and add
  the `type:` label.
- Assign yourself the task when you start it, and move it across the board as it progresses.

**Read more:** [CONTRIBUTING.md](../CONTRIBUTING.md) (commands for each step),
[AGENTS.md](../AGENTS.md) (rules every coding agent follows),
[definition-of-done.md](definition-of-done.md) (the merge checklist),
[api-contract.md](api-contract.md) (endpoints and fields).
