# Implementation Plan: User Registration (US-1-T-9)

**Branch**: `task/US-1-T-9` | **Date**: 2026-11-18 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/004-user-registration/spec.md` (issue #71)

## Summary

Add `POST /auth/register` to the backend, exactly as written in `docs/api-contract.md` (Auth
section, merged in #70/#79): trim and lowercase the email, check its form and the password length,
refuse duplicates with `409`, hash the password with Argon2 and store only the hash. On the
frontend, add a Register page reached from a link on the Login page; on success the app returns
to Login with a success notice and the email filled in (clarified option A). No schema change, no
contract change.

## Technical Context

**Language/Version**: Python 3.11+ (backend), TypeScript 5 + React 19 (frontend)

**Primary Dependencies**: FastAPI, SQLAlchemy, Pydantic (existing); `pwdlib[argon2]` (new, named in
the contract; see Constitution Check)

**Storage**: PostgreSQL in dev/prod, SQLite in tests; existing `users` table (`id`, `email` unique,
`password_hash`)

**Testing**: pytest + FastAPI `TestClient` (`backend/tests/`); Vitest + Testing Library
(`*.test.tsx`)

**Target Platform**: Web (desktop and iPhone Safari)

**Project Type**: Web application (`backend/` + `frontend/`)

**Performance Goals**: Registration completes in well under a second; Argon2 default cost is fine at
course scale

**Constraints**: Contract is authoritative (status codes and exact `detail` strings); no new frontend
dependency (no router); students must be able to explain every line

**Scale/Scope**: A handful of users; one endpoint, one page, small edits to two existing files

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Learning-first | Small pieces: one pure validation module, one endpoint, one page; no clever abstractions | Pass |
| II. Consistency | snake_case + type hints in Python; named exports, PascalCase component in TS; `HTTPException` for errors | Pass |
| III. Test before merge | Endpoint happy path + each error path; pure `normalize_email` / `validate_registration` get edge-case tests; every acceptance criterion gets a test named `US-1-T-9…` | Pass |
| IV. Review before merge | One PR from `task/US-1-T-9`, `Closes #71` | Pass |
| V. Contract-driven | Endpoint, fields, statuses and messages copied from `docs/api-contract.md`; contract not changed | Pass |
| VI. Issue/spec first | Issue #71 exists; task file `docs/tasks/sprint-2/US-1-T-9.md` must be the first commit, tagged `US-1-T-9-base` | Pass (task file still to be written) |
| Quality 2: no unnecessary deps | `pwdlib[argon2]` is new. The contract names it and says team approval is requested in the PR. **Confirm the team approved it before adding it to `backend/requirements.txt`.** | Pass, pending approval |
| Quality 3: error handling | 400 / 409 per contract; frontend shows a readable message for every failure | Pass |
| Quality 4: env config | No secrets needed for register (`SECRET_KEY` is only for login) | Pass |
| Stop rule: schema change | None: `users` already has `email UNIQUE` and `password_hash` | Pass |

**Post-design re-check**: Pass. The design adds no table, column, endpoint or dependency beyond
those already in the contract.

## Project Structure

### Documentation (this feature)

```text
specs/004-user-registration/
├── plan.md              # This file
├── research.md          # Phase 0: decisions
├── data-model.md        # Phase 1: User account + validation rules
├── quickstart.md        # Phase 1: how to check it works
├── contracts/
│   └── register.md      # Pointer to docs/api-contract.md + UI contract for the Register page
└── tasks.md             # Phase 2 (/speckit-tasks; not created here)
```

### Source Code (repository root)

```text
backend/
├── auth.py                     # EDIT: add normalize_email, validate_registration, hash_password
├── main.py                     # EDIT: add RegisterRequest/RegisterResponse + POST /auth/register
├── requirements.txt            # EDIT: add pwdlib[argon2] (after team approval)
└── tests/
    ├── test_auth_validation.py # NEW: pure-function tests (happy path + edge cases)
    └── test_auth_register.py   # NEW: endpoint tests via TestClient

frontend/src/
├── api.ts                      # EDIT: add registerUser(email, password)
├── api.test.ts                 # NEW: registerUser error mapping
├── App.tsx                     # EDIT: 'login' | 'register' view state, success notice, prefilled email
├── App.test.tsx                # NEW: register → back to login with notice and email
└── pages/
    ├── Login.tsx               # EDIT: "Create an account" link, optional notice + initial email props
    ├── Login.test.tsx          # NEW: link and success notice tests
    ├── Register.tsx            # NEW: register form
    └── Register.test.tsx       # NEW: form, errors, double-submit, back link
```

**Structure Decision**: Existing web-app layout. Validation and hashing go in `backend/auth.py`
(the module already reserved for auth) as plain functions so they can be unit-tested without the
database; the route goes in `backend/main.py` next to the other routes. The frontend switches
between Login and Register with React state in `App.tsx`, as it already does for logged-in vs
logged-out, so no router dependency is needed.

## Complexity Tracking

No constitution violations to justify.
