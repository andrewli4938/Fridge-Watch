# FridgeWatch Constitution (TEAM RULES + AGENT RULES)

## Core Principles

### I. Learning-First Development
This is a university software engineering course (CSE 115A). The primary goal is learning — shipping working software is the vehicle, not the destination.
- **Human Understanding Required**: Every team member MUST be able to explain any code they submit in their own words. If you cannot explain it, you cannot merge it.
- **Agent-Assisted, Not Agent-Authored**: Coding agents (Copilot, Cursor, Claude, ChatGPT, Gemini, etc.) are tools, not teammates. They may generate boilerplate, configuration, scaffolding, and repetitive CRUD operations. Business logic, data validation, and architectural decisions MUST be understood and owned by the student.
- **Ask Before Generating**: When using an agent, ask for one small piece at a time. Run and understand what it gives you before asking for the next piece.

### II. Code Consistency Across Contributors
Five people contributing to one codebase demands shared conventions. All code — whether agent-generated or hand-written — MUST follow the project's coding standards.
- **Python (Backend)**: Follow PEP 8 naming (snake_case for functions/variables, PascalCase for classes). Use type hints on all function signatures.
- **TypeScript (Frontend)**: Use camelCase for variables/functions, PascalCase for React components and types/interfaces. Prefer named exports.
- **API Contract**: The shared CONTRACT.md defines all endpoints, request/response shapes, and database schema. Any API change MUST be reflected in CONTRACT.md BEFORE code is written.
- **File Ownership**: Each team member works in their assigned files per the sprint plan. Do not modify another member's files without coordinating first.

### III. Test Before Merge
Code is not done until it is tested. The testing bar is practical, not academic.
- **Backend API Endpoints**: Every API endpoint (GET, POST, DELETE, PUT/PATCH) MUST have at least one automated test using pytest that verifies the happy path. Edge case tests are encouraged but not required for Sprint 1.
- **Backend Business Logic**: Pure functions (e.g., expiration date calculation, status determination) MUST have automated unit tests covering at least the happy path and one edge case.
- **Frontend Pages/Components**: Manual testing is acceptable. Before marking a frontend task as done, the developer MUST verify the component renders correctly, handles user input, and communicates with the backend API.
- **Integration**: Before merging, verify that your piece works with the pieces it depends on (e.g., frontend page calls the correct API endpoint and handles the response).

### IV. Review Before Merge
No code reaches the main branch without a second pair of eyes.
- **Pull Request Required**: All code MUST be submitted via pull request to the main branch. Direct pushes to main are prohibited.
- **One Reviewer Required**: At least one other team member MUST review and approve the PR before merge.
- **Review Checklist**: Reviewers verify: (1) code follows naming conventions, (2) no obvious bugs or missing error handling, (3) tests exist for backend code, (4) the author can explain what the code does.
- **Small PRs Preferred**: Submit focused PRs that address one task or feature. Avoid combining unrelated changes.

### V. Contract-Driven Development
The API contract is the team's shared language between frontend and backend.
- **CONTRACT.md Is Authoritative**: The data shapes, endpoint paths, and database schema in CONTRACT.md are the source of truth. Frontend developers code against the contract. Backend developers implement the contract.
- **Contract Changes Require Communication**: Any change to CONTRACT.md must be announced in the team's group chat before being committed, so all affected team members can adapt.
- **Stub Early, Integrate Late**: Backend developers expose stubbed endpoints early (returning hardcoded data matching the contract). Frontend developers build against stubs. Real integration happens when both sides are ready.

## Quality Standards

1. **Technology Stack**: React + TypeScript (frontend), FastAPI + Python (backend), PostgreSQL (database).
2. **No Unnecessary Dependencies**: Do not add npm packages or pip packages without discussing with the team. Prefer standard library and framework built-ins.
3. **Error Handling**: Backend endpoints MUST return appropriate HTTP status codes (400 for bad input, 401 for unauthorized, 404 for not found, 500 for server errors). Frontend MUST handle API errors gracefully (show a user-friendly message, not a blank screen or console error).
4. **Environment Configuration**: Database credentials, API URLs, and secrets MUST be stored in environment variables or .env files, never hardcoded. .env files MUST be in .gitignore.

## Development Workflow

1. **Branch per Task**: Create a feature branch from main for each task (e.g., `feat/add-item-endpoint`, `feat/inventory-list-page`).
2. **Work → Test → PR → Review → Merge**: No shortcuts. Every piece of code follows this path.
3. **Communicate Blockers Early**: If you're stuck for more than 30 minutes, post in the group chat. Don't wait until standup.
4. **For any Bootstrapping -> e.g Creating folders**: Create a branch, never work on main directly and create a pull request.

## Governance

This Constitution is the shared standard for all code contributions to FridgeWatch.
All pull requests and code changes MUST comply with its principles.
Amendments require team discussion and agreement.

**Version**: 1.0.0 | **Ratified**: 2026-10-26
