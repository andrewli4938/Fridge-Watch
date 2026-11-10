# AGENTS.md

FridgeWatch tracks food in a user's fridge and flags what is expiring. It's a CSE 115A team
project: React + TypeScript frontend (`frontend/`), FastAPI + PostgreSQL backend (`backend/`),
with JWT auth.

## Commands

```bash
pip install -r backend/requirements.txt    # run backend commands from the repo root
uvicorn backend.main:app --reload
pytest backend/tests -v
cd frontend && npm ci && npm run lint && npm run typecheck && npm run build
```

Config comes from `DATABASE_URL` (backend) and `VITE_API_URL` in `frontend/.env.local`.

## Rules

1. Read `.specify/memory/constitution.md` before starting. If a request conflicts with it, stop and say so.
2. Work only from a GitHub issue. Graded tasks live on branch `task/<task ID>` (e.g. `task/US-1-T-3`); everything else on `<type>/<issue-number>-<short-name>`. Never commit to `main`.
3. On a task branch, the first commit is the task file `docs/tasks/sprint-<N>/<task ID>.md` alone, tagged `<task ID>-base`, because the course grades spec-first from the git history. Never write code before it exists, and never rebase, amend, squash or force-push a task branch; bring in `main` with `git merge`.
4. Every acceptance criterion in the task file gets at least one test whose name starts with the task ID, and the test must fail without the implementation. Never weaken a test to make it pass.
5. Stories are designed with Spec Kit in `specs/NNN-name/`. Its `tasks.md` steps are for `/speckit-implement` only; never turn them into issues. People split a story into graded tasks, and a spec never replaces a task's own task file (draft that with `/task-file <ID>`).
6. Use the endpoints, fields and tables exactly as written in `docs/api-contract.md`, because the frontend and backend are built in parallel against it. If the task needs a change there, stop and say so.
7. Edit only files the issue or spec names. Ask before editing `frontend/src/components/ui/` (generated) or adding a dependency (the team approves new dependencies).
8. Backend tests use pytest in `backend/tests/`; frontend tests are `*.test.tsx` files. Pure logic also gets an edge-case test.
9. Write small pieces the author can explain line by line, because students must explain every line they merge.

## Stop and ask when

- Two valid designs exist and the spec doesn't pick one.
- A test still fails after 3 attempts.
- The code would contradict the spec, the contract or the constitution.
- An action would delete data or change the database schema.

## More context (read when relevant)

- `docs/code-style.md`: naming, typing, error handling
- `docs/testing.md`: what to test and how
- `docs/definition-of-done.md`: the merge checklist
- `docs/workflow.md`: task IDs, story numbers, and the graded task steps
- `docs/task-template.md`: the task file shape (keep its headings exactly)
- `CONTRIBUTING.md`: the full git commands
