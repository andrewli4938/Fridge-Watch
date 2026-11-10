# FridgeWatch — Definition of Done

Every task — whether backend endpoint, frontend page, bug fix, or refactor — MUST satisfy ALL applicable items on this checklist before it is considered complete and merge-ready.

## Code Quality
- [ ] Code follows the project naming conventions (see [code-style.md](code-style.md))
  - Python: snake_case functions/variables, PascalCase classes, type hints on all function signatures
  - TypeScript: camelCase variables/functions, PascalCase components/types, named exports
- [ ] No hardcoded secrets, database credentials, or API URLs in source code
- [ ] No unnecessary new dependencies added without team discussion
- [ ] Code is readable — another team member can understand it without the author explaining it verbally
- [ ] If an agent generated any code, the author can explain every line in their own words

## Testing
- [ ] **Backend endpoints**: At least one automated pytest test covering the happy path
- [ ] **Backend business logic** (pure functions like expiration calculation): At least one automated test for happy path + one edge case
- [ ] **Graded tasks**: every acceptance criterion has at least one committed test whose name starts with the task ID, and it fails without the implementation (frontend included)
- [ ] **Frontend**: Developer has also manually verified the component renders, handles input, and communicates with the API correctly
- [ ] No existing tests are broken by the change

## Integration
- [ ] Code works with its dependencies (e.g., frontend page successfully calls the backend API it depends on)
- [ ] API request/response shapes match [api-contract.md](api-contract.md)
- [ ] If [api-contract.md](api-contract.md) was changed, the change was announced in the group chat

## Version Control
- [ ] Work is tracked by a GitHub issue on the Scrum board
- [ ] Work is on a branch named `task/<task ID>` for graded tasks, otherwise `<type>/<issue-number>-<short-description>` (not directly on main)
- [ ] Graded tasks: the task file was the first commit, alone, tagged `<task ID>-base`; the PR is merged with a merge commit and tagged `<task ID>-done`
- [ ] Commit messages are descriptive (not "fix stuff" or "update")
- [ ] PR description links its issue with `Closes #<number>` and says what changed and why
- [ ] For user stories: the spec in `specs/NNN-feature-name/` is committed and matches what was built
- [ ] At least one teammate has reviewed and approved the PR
- [ ] No merge conflicts with main

## Documentation
- [ ] README is updated if the change affects how to run or set up the project
- [ ] If a new endpoint was added or changed, [api-contract.md](api-contract.md) is updated
