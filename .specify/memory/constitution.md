<!--
Sync Impact Report
- Version: 1.1.0 -> 1.2.0 (MINOR): aligned with the CSE 115A Sprint Task Specifications.
  Graded tasks need a task file committed first, task/<id> branches, -base/-done tags, and an
  automated test per acceptance criterion (frontend included).
- Version: 1.0.0 -> 1.1.0 (MINOR: new principle and workflow rules added; nothing removed)
- Merged the two drifted copies (guidelines/team-rules/constitution.md and
  agent-files/.specify/memory/constitution.md) into this single file.
- Added principle VI. Issue-Tracked, Spec-Driven Work.
- Development Workflow: added issue-first, branch naming, and spec steps; kept the bootstrapping rule.
- Updated paths: CONTRACT.md -> docs/api-contract.md.
- Templates checked: .specify/templates/plan-template.md (Constitution Check reads this file), no edits needed.
-->

# FridgeWatch Constitution

## Core Principles

### I. Learning-First Development
This is a university software engineering course (CSE 115A). The primary goal is learning — shipping working software is the vehicle, not the destination.
- **Human Understanding Required**: Every team member MUST be able to explain any code they submit in their own words. If you cannot explain it, you cannot merge it.
- **Agent-Assisted, Not Agent-Authored**: Coding agents (Copilot, Cursor, Claude, ChatGPT, Gemini, etc.) are tools, not teammates. They may generate boilerplate, configuration, scaffolding, and repetitive CRUD operations. Business logic, data validation, and architectural decisions MUST be understood and owned by the student.
- **Ask Before Generating**: When using an agent, ask for one small piece at a time. Run and understand what it gives you before asking for the next piece.

### II. Code Consistency Across Contributors
Five people contributing to one codebase demands shared conventions. All code — whether agent-generated or hand-written — MUST follow the project's coding standards in `docs/code-style.md`.
- **Python (Backend)**: Follow PEP 8 naming (snake_case for functions/variables, PascalCase for classes). Use type hints on all function signatures.
- **TypeScript (Frontend)**: Use camelCase for variables/functions, PascalCase for React components and types/interfaces. Prefer named exports.
- **API Contract**: `docs/api-contract.md` defines all endpoints, request/response shapes, and database schema. Any API change MUST be reflected in the contract BEFORE code is written.
- **File Ownership**: Each team member works in their assigned files per the sprint plan. Do not modify another member's files without coordinating first.

### III. Test Before Merge
Code is not done until it is tested. The testing bar is practical, not academic (details in `docs/testing.md`).
- **Backend API Endpoints**: Every API endpoint (GET, POST, DELETE, PUT/PATCH) MUST have at least one automated test using pytest that verifies the happy path. Edge case tests are encouraged.
- **Backend Business Logic**: Pure functions (e.g., expiration date calculation, status determination) MUST have automated unit tests covering at least the happy path and one edge case.
- **Graded Tasks**: Every acceptance criterion in a task file MUST have at least one committed automated test whose name starts with the task ID, frontend and backend alike (CSE 115A Sprint Task Specifications).
- **Frontend Pages/Components**: In addition, the developer MUST manually verify the component renders correctly, handles user input, and communicates with the backend API.
- **Integration**: Before merging, verify that your piece works with the pieces it depends on (e.g., frontend page calls the correct API endpoint and handles the response).

### IV. Review Before Merge
No code reaches the main branch without a second pair of eyes.
- **Pull Request Required**: All code MUST be submitted via pull request to the main branch. Direct pushes to main are prohibited.
- **One Reviewer Required**: At least one other team member MUST review and approve the PR before merge.
- **Review Checklist**: Reviewers verify: (1) code follows naming conventions, (2) no obvious bugs or missing error handling, (3) tests exist for backend code, (4) the author can explain what the code does, (5) the PR links its issue.
- **Small PRs Preferred**: Submit focused PRs that address one task or feature. Avoid combining unrelated changes.

### V. Contract-Driven Development
The API contract is the team's shared language between frontend and backend.
- **The Contract Is Authoritative**: The data shapes, endpoint paths, and database schema in `docs/api-contract.md` are the source of truth. Frontend developers code against the contract. Backend developers implement the contract.
- **Contract Changes Require Communication**: Any change to the contract must be announced in the team's group chat before being committed, so all affected team members can adapt.
- **Stub Early, Integrate Late**: Backend developers expose stubbed endpoints early (returning hardcoded data matching the contract). Frontend developers build against stubs. Real integration happens when both sides are ready.

### VI. Issue-Tracked, Spec-Driven Work
The Scrum board is the single view of what the team is doing, and a spec is written before code.
- **Issue First**: Every piece of work MUST have a GitHub issue on the Scrum board, created from one of the issue templates, before a branch is made.
- **Every PR Links an Issue**: Every pull request MUST include `Closes #<issue>` (or `Refs #<issue>` for partial work). PRs without a linked issue are not reviewed.
- **Spec Before Code**: Every graded task MUST have its task file `docs/tasks/sprint-N/<task ID>.md` committed alone as the first commit on `task/<task ID>`, tagged `<task ID>-base`, before any implementation. Stories with shared design SHOULD get a story-level spec in `specs/NNN-feature-name/` with Spec Kit. The team, not Spec Kit, splits a story into graded tasks; `tasks.md` steps are never tracked as issues.
- **Specs Describe What, Plans Describe How**: `spec.md` holds user scenarios and requirements with no implementation detail; `plan.md` and `tasks.md` hold the technical approach. The plan MUST pass the Constitution Check.

## Quality Standards

1. **Technology Stack**: React + TypeScript (frontend), FastAPI + Python (backend), PostgreSQL (database).
2. **No Unnecessary Dependencies**: Do not add npm packages or pip packages without discussing with the team. Prefer standard library and framework built-ins.
3. **Error Handling**: Backend endpoints MUST return appropriate HTTP status codes (400 for bad input, 401 for unauthorized, 404 for not found, 500 for server errors). Frontend MUST handle API errors gracefully (show a user-friendly message, not a blank screen or console error).
4. **Environment Configuration**: Database credentials, API URLs, and secrets MUST be stored in environment variables or .env files, never hardcoded. .env files MUST be in .gitignore.

## Development Workflow

1. **Issue → Branch → Spec → Code → PR → Review → Merge**: No shortcuts. Every piece of work follows this path (see `CONTRIBUTING.md`).
2. **Branch per Issue**: Graded tasks use `task/<task ID>` (e.g., `task/US-1-T-3`) and are merged with a merge commit tagged `<task ID>-done`. Other work uses `<type>/<issue-number>-<short-description>` (e.g., `fix/31-null-expiration-status`). Never rebase, amend or force-push a task branch.
3. **Communicate Blockers Early**: If you're stuck for more than 30 minutes, post in the group chat. Don't wait until standup.
4. **Bootstrapping Too**: Setup work such as creating folders also gets an issue, a branch, and a pull request. Never work on main directly.

## Governance

This Constitution is the shared standard for all code contributions to FridgeWatch.
All pull requests and code changes MUST comply with its principles.
Amendments require team discussion and agreement, are made by pull request to this file, and bump the version below (MAJOR: a principle removed or redefined; MINOR: a principle or rule added; PATCH: wording only).

**Version**: 1.2.0 | **Ratified**: 2026-10-26 | **Last Amended**: 2026-11-10
