# FridgeWatch

## Frontend setup

The React + TypeScript frontend lives in `frontend/`. Use Node.js 22.12 or newer:

```bash
cd frontend
npm ci
npm run dev
```

The app intentionally renders a blank page until feature work begins. See
[the frontend README](frontend/README.md) for the setup explanation, checks, and
instructions for adding shadcn/ui components.

## Contributors
- **Rin Kaur**
- **Andrew Li**
- **Donovan Thomas**
- **Jennifer Wolfe**
- **Israel Tellez**

**Course:** CSE115A - Intro to Software Engineering

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) before starting work. In short: every change starts
from an issue on the Scrum board, user stories get a spec in `specs/` first (GitHub Spec Kit),
and every pull request links its issue with `Closes #<number>`. Coding agents read
[AGENTS.md](AGENTS.md).

- **Creating / working on new issues:** [docs/workflow.md](docs/workflow.md) explains user
  stories, tasks, and how they connect to specs, with a worked example.

## Repository layout

```text
Fridge-Watch/
├── AGENTS.md                  # Instructions for every coding agent
├── CLAUDE.md                  # Imports AGENTS.md for Claude Code
├── CONTRIBUTING.md            # Issue → branch → spec → PR workflow
├── .github/
│   ├── ISSUE_TEMPLATE/        # User story, task, and bug templates
│   └── pull_request_template.md
├── .claude/skills/            # Spec Kit commands, read by Claude Code, Cursor and Copilot (generated)
├── .specify/                  # GitHub Spec Kit
│   ├── memory/constitution.md # Team constitution: rules for humans and agents
│   ├── templates/             # Spec, plan, and tasks templates
│   └── scripts/               # Scripts the Spec Kit commands run
├── specs/                     # One folder per feature: spec.md, plan.md, tasks.md
├── docs/
│   ├── api-contract.md        # Endpoints, JSON shapes, DB schema (source of truth)
│   ├── code-style.md          # Naming, typing, imports, git conventions
│   ├── testing.md             # What must be tested and how
│   ├── definition-of-done.md  # Checklist before merge
│   ├── workflow.md            # How stories, tasks, and specs fit together
│   └── planning/              # Release plan and sprint plans
├── backend/                   # FastAPI app
└── frontend/                  # React + TypeScript app
```
