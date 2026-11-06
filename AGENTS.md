# AGENTS.md

Instructions for AI coding agents (Claude Code, Copilot, Cursor, Codex, Gemini, and others)
working in this repository. Humans should read [CONTRIBUTING.md](CONTRIBUTING.md) first.
Both describe the same rules.

## Project

FridgeWatch is a web app that helps users track the food in their refrigerator, see what is
fresh, expiring soon, or expired, and reduce food waste. It is a five-person team project for
CSE 115A (UCSC), built with Scrum in four two-week sprints. Release: December 1, 2026.

| Layer | Technology |
|---|---|
| Frontend | React + TypeScript, Vite, Tailwind, shadcn/ui (`frontend/`) |
| Backend | FastAPI, SQLAlchemy (`backend/`) |
| Database | PostgreSQL |
| Auth | JWT: login returns a token, later requests send it in the `Authorization` header |

## Commands

```bash
# Backend (run from the repo root; imports use the `backend.` package prefix)
pip install -r backend/requirements.txt
uvicorn backend.main:app --reload
pytest backend/tests -v

# Frontend
cd frontend
npm ci
npm run dev
npm run lint
npm run typecheck
npm run build
```

Copy `frontend/.env.example` to `frontend/.env.local` and set `VITE_API_URL`. The backend
reads `DATABASE_URL` from the environment or a `.env` file. Never commit `.env` files.

## Where things are

| Path | What it is |
|---|---|
| `.specify/memory/constitution.md` | Team constitution. Non-negotiable rules for humans and agents. |
| `docs/api-contract.md` | API endpoints, JSON shapes, database schema. Source of truth. |
| `docs/code-style.md` | Naming, typing, imports, error handling, git conventions. |
| `docs/testing.md` | What must be tested and how. |
| `docs/definition-of-done.md` | Checklist every task meets before merge. |
| `docs/planning/` | Release plan and sprint plans. |
| `specs/NNN-feature-name/` | Spec Kit feature specs: `spec.md`, `plan.md`, `tasks.md`. |
| `.specify/templates/`, `.specify/scripts/` | Spec Kit templates and scripts. Do not hand-edit. |
| `.claude/skills/`, `.github/skills/` | Spec Kit commands for Claude Code and Copilot. Generated. |

## Rules agents must follow

1. **Read the constitution first.** If a request conflicts with it, stop and say so.
2. **Work from an issue.** Every change belongs to a GitHub issue. Ask for the issue number if
   you were not given one. Branch name: `<type>/<issue-number>-<short-description>`, e.g.
   `feat/23-login-api`. Never commit to `main`.
3. **Spec before code for user stories.** If the issue is a user story and
   `specs/NNN-feature-name/` does not exist yet, run the Spec Kit flow below before writing code.
4. **Follow the contract.** Do not change endpoint paths, request/response fields, or tables
   unless `docs/api-contract.md` was changed first. If the task needs a contract change, say so
   instead of improvising.
5. **Small, explainable pieces.** The author must be able to explain every line (constitution
   principle I). Generate one small piece at a time, and do not write business logic the user
   has not asked for.
6. **Stay in scope.** Only edit the files the issue or spec names. Ask before touching another
   teammate's files, `frontend/src/components/ui/`, or adding a dependency.
7. **Tests.** Every backend endpoint gets a pytest happy-path test; pure business logic gets a
   happy path and one edge case. Frontend is verified manually (see `docs/testing.md`).
8. **PRs.** Use `.github/pull_request_template.md`, include `Closes #<issue>`, and check off the
   Definition of Done.

## Spec Driven Development (GitHub Spec Kit)

One spec folder per user story issue. Run these in order on the story's branch:

| Step | Command (Claude Code / Copilot) | Output |
|---|---|---|
| 1. Specify | `/speckit-specify <paste the user story issue>` | `specs/NNN-feature-name/spec.md` |
| 2. Clarify (optional) | `/speckit-clarify` | open questions resolved in `spec.md` |
| 3. Plan | `/speckit-plan <stack and constraints>` | `plan.md`, `research.md`, `data-model.md`, `contracts/` |
| 4. Tasks | `/speckit-tasks` | `tasks.md` |
| 5. Analyze (optional) | `/speckit-analyze` | consistency report across spec, plan, tasks |
| 6. Implement | `/speckit-implement` | code, one task at a time |

- Commit the spec, plan, and tasks before the code, so reviewers can check the code against them.
- Link the spec folder in the issue's "Spec link" field and in the PR.
- `spec.md` says what and why, never how. Technical choices go in `plan.md`.
- Anything in `contracts/` must agree with `docs/api-contract.md`. If they differ, update the
  shared contract through its own PR first.
- The active feature is tracked in `.specify/feature.json`, which is local and gitignored.

If your tool has no Spec Kit commands (Cursor, Codex, ChatGPT), follow the same steps by hand
using the templates in `.specify/templates/`.

## IDs and naming

- User stories use release plan IDs: `US-1.1`, `US-2.3`. Tasks under a story: `US-1.1-T1`.
- Spec folders are numbered by Spec Kit: `specs/002-user-auth/`.
- Commit messages: imperative and brief, e.g. `Add POST /auth/register endpoint`.
