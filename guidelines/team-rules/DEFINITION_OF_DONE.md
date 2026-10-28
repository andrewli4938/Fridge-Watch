# FridgeWatch — Definition of Done

Every task — whether backend endpoint, frontend page, bug fix, or refactor — MUST satisfy ALL applicable items on this checklist before it is considered complete and merge-ready.

## Code Quality
- [ ] Code follows the project naming conventions (see `agent-files/rules/code-style.md`)
  - Python: snake_case functions/variables, PascalCase classes, type hints on all function signatures
  - TypeScript: camelCase variables/functions, PascalCase components/types, named exports
- [ ] No hardcoded secrets, database credentials, or API URLs in source code
- [ ] No unnecessary new dependencies added without team discussion
- [ ] Code is readable — another team member can understand it without the author explaining it verbally
- [ ] If an agent generated any code, the author can explain every line in their own words

## Testing
- [ ] **Backend endpoints**: At least one automated pytest test covering the happy path
- [ ] **Backend business logic** (pure functions like expiration calculation): At least one automated test for happy path + one edge case
- [ ] **Frontend**: Developer has manually verified the component renders, handles input, and communicates with the API correctly
- [ ] No existing tests are broken by the change

## Integration
- [ ] Code works with its dependencies (e.g., frontend page successfully calls the backend API it depends on)
- [ ] API request/response shapes match CONTRACT.md
- [ ] If CONTRACT.md was changed, the change was announced in the group chat

## Version Control
- [ ] Work is on a feature branch (not directly on main)
- [ ] Commit messages are descriptive (not "fix stuff" or "update")
- [ ] PR has a brief description of what changed and why
- [ ] At least one teammate has reviewed and approved the PR
- [ ] No merge conflicts with main

## Documentation
- [ ] README is updated if the change affects how to run or set up the project
- [ ] If a new endpoint was added or changed, CONTRACT.md is updated
