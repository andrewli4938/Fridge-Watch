# Implementation Plan: User Login (US-1-T-10)

**Branch**: `task/US-1-T-10` | **Date**: 2026-11-18 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/005-user-login/spec.md` (issue #72)

## Summary

Add `POST /auth/login` exactly as written in `docs/api-contract.md`: normalize the email with the
existing `normalize_email()`, look the user up, verify the password with the existing
`password_hasher`, and return a PyJWT HS256 token (`sub` = user id, `exp` = 24 hours) signed with
`SECRET_KEY`. Unknown email and wrong password both return `401 "Incorrect email or password."`.
On the frontend, add `loginUser()` to `api.ts`; `App` calls it on sign-in, keeps the token in memory,
and passes it to `fetchItems` and `createItem`. No schema change, no contract change.

## Technical Context

**Language/Version**: Python 3.11+ (backend), TypeScript 5 + React 19 (frontend)

**Primary Dependencies**: FastAPI, SQLAlchemy, Pydantic, `pwdlib[argon2]` (existing); `PyJWT` (new,
named in the contract, team-approved 2026-11-18)

**Storage**: Existing `users` table, read only

**Testing**: pytest + FastAPI `TestClient` (`backend/tests/`); Vitest + Testing Library (`*.test.tsx`, `*.test.ts`)

**Target Platform**: Web (desktop and iPhone Safari)

**Project Type**: Web application (`backend/` + `frontend/`)

**Performance Goals**: Sign-in answers in well under a second (one Argon2 verify)

**Constraints**: Contract is authoritative (status codes, exact `detail`, token claims); no new
frontend dependency; token kept in memory only (saving it is US-1-T-12); token checking on other
endpoints is US-1-T-11

**Scale/Scope**: One endpoint, one API function, small edits to `App.tsx`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Learning-first | Two small pure helpers (`create_access_token`, `verify_password`), one endpoint, one API function | Pass |
| II. Consistency | snake_case + type hints; named exports in TS; `HTTPException` for errors | Pass |
| III. Test before merge | Endpoint happy path and both 401 paths; pure token helper gets happy-path and edge-case (missing `SECRET_KEY`) tests; every acceptance criterion gets a test named `US-1-T-10…` | Pass |
| IV. Review before merge | One PR from `task/US-1-T-10`, `Closes #72` | Pass |
| V. Contract-driven | Endpoint, fields, statuses, message and token claims copied from `docs/api-contract.md`; contract not changed | Pass |
| VI. Issue/spec first | Issue #72 exists; task file `docs/tasks/sprint-2/US-1-T-10.md` is the first commit, tagged `US-1-T-10-base` | Pass (task file still to be written) |
| Quality 2: no unnecessary deps | `PyJWT` is new; named in the contract and approved by the team on 2026-11-18 | Pass |
| Quality 3: error handling | 401 per contract; frontend shows a readable message for every failure | Pass |
| Quality 4: env config | `SECRET_KEY` read from the environment, never hardcoded; tests set their own value | Pass |
| Stop rule: schema change | None | Pass |

**Post-design re-check**: Pass. The design adds no table, column or endpoint beyond the contract,
and its only new dependency is the approved `PyJWT`.

## Project Structure

### Documentation (this feature)

```text
specs/005-user-login/
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/login.md   # Phase 1
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
backend/
├── requirements.txt          # + PyJWT
├── auth.py                   # + INCORRECT_LOGIN_MESSAGE, ACCESS_TOKEN_LIFETIME,
│                             #   verify_password(), create_access_token()
├── main.py                   # + LoginRequest, LoginResponse, POST /auth/login
└── tests/
    ├── conftest.py           # + SECRET_KEY for tests
    ├── test_auth_login.py    # new: endpoint tests
    └── test_auth_token.py    # new: pure helper tests

frontend/src/
├── api.ts                    # + loginUser()
├── api.test.ts               # + loginUser tests
├── App.tsx                   # token state; sign-in calls loginUser; token passed to item calls
└── App.test.tsx              # + sign-in flow tests; existing tests mock /auth/login
```

**Structure Decision**: Existing web application layout. Auth helpers stay in `backend/auth.py` next
to the registration helpers they reuse; the endpoint goes in `backend/main.py` next to
`/auth/register`. `Login.tsx` needs no change: its `onSubmit` already shows a rejected `Error`'s
message and disables the button while submitting.

## Complexity Tracking

No violations.
