# How we work: stories, tasks, and specs

**Issues track the work. Specs hold the requirements.** No issue, no branch, no PR.
Commands for each step are in [CONTRIBUTING.md](../CONTRIBUTING.md).

## The three issue forms

| Form | What it is | Title | Closed by |
|---|---|---|---|
| User story | One feature from the release plan, in one sentence plus notes. | `US-2.1: Edit and remove items` | Hand, once its tasks are done and the spec's scenarios pass in the app |
| Task | One PR, about 1 to 6 hours. A sub-issue of its story, or a chore with no story. | `US-2.1-T2: Add PATCH /items/{id}` or `Chore: Add pytest setup` | Its PR's `Closes #N` |
| Bug | Something broken. | `Bug: delete shows success on 404` | Its PR's `Closes #N` |

## A story from start to finish

```mermaid
flowchart LR
    S[Story issue] -- /speckit-specify, plan, tasks --> SP[specs/NNN-name/<br/>spec, plan, tasks.md]
    SP -- spec PR: Refs #story --> M[merged to main]
    M -- group tasks.md into --> T[Task sub-issues]
    T -- one PR each: Closes #task --> D[done]
    D -. check scenarios, close by hand .-> S
```

1. **Write the spec.** Branch `docs/<story#>-<name>`. Run `/speckit-specify` with the story
   issue pasted in, then `/speckit-clarify` if anything is unclear, `/speckit-plan`, and
   `/speckit-tasks`.
2. **Merge the spec.** Its PR says `Refs #<story#>`, not `Closes`, so the story stays open.
   Put the spec link in the story.
3. **Make task issues.** `tasks.md` has many small steps (T001, T002, ...). Group them into
   2 to 5 PR-sized tasks, one area each (backend or frontend), and add each as a sub-issue
   of the story. Write the T-numbers in **Spec items**.
4. **Build.** Branch `feat/<task#>-<name>`. Code it by hand, or with
   `/speckit-implement T004–T007 only` (always give the IDs, or it does the whole list).
   The PR says `Closes #<task#>`. A teammate reviews it against the spec.
5. **Close the story.** When every task is closed, try the spec's scenarios in the running app,
   then close the story.

## Rules of thumb

- Changes to `docs/api-contract.md` or the database go in their own PR first. Tell the group chat.
- Small tasks and bugs with clear acceptance criteria skip the spec.
- `spec.md` is the source of truth. Change requirements there, not in the story issue.
- When an agent creates an issue for you, tell it to use the headings from
  `.github/ISSUE_TEMPLATE/` and add the `type:` label.
