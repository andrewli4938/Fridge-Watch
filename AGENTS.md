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
2. Work only from a GitHub issue, on a branch named `<type>/<issue-number>-<short-name>`, because every PR must close an issue. Never commit to `main`.
3. For a user story, write `specs/NNN-name/` with `/speckit-specify`, `/speckit-plan` and `/speckit-tasks` before writing code, because reviewers check the code against the spec.
4. Use the endpoints, fields and tables exactly as written in `docs/api-contract.md`, because the frontend and backend are built in parallel against it. If the task needs a change there, stop and say so.
5. Edit only files the issue or spec names. Ask before editing `frontend/src/components/ui/` (generated) or adding a dependency (the team approves new dependencies).
6. Add a pytest happy-path test for every backend endpoint, and a happy-path plus edge-case test for pure logic.
7. Write small pieces the author can explain line by line, because students must explain every line they merge.

## Stop and ask when

- Two valid designs exist and the spec doesn't pick one.
- A test still fails after 3 attempts.
- The code would contradict the spec, the contract or the constitution.
- An action would delete data or change the database schema.

## More context (read when relevant)

- `docs/code-style.md`: naming, typing, error handling
- `docs/testing.md`: what to test and how
- `docs/definition-of-done.md`: the merge checklist
- `CONTRIBUTING.md`: the full issue → spec → PR workflow
