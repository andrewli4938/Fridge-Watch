# Implementation Plan: Only Show Each User Their Own Fridge (US-1-T-11)

**Branch**: `task/US-1-T-11` | **Date**: 2026-11-24 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/009-user-scoped-items/spec.md` (issue #73)

## Summary

Replace the `get_current_user_id()` stub in `backend/auth.py` with a FastAPI dependency that reads
`Authorization: Bearer <token>` (FastAPI's built-in `HTTPBearer`), decodes it with PyJWT using
`SECRET_KEY` and HS256, and checks that `sub` names an existing user. Anything else raises the
contract's `401 {"detail": "Not authenticated"}` with `WWW-Authenticate: Bearer`. The item endpoints
already filter by `user_id`, so they need no change; `GET /products/{barcode}` gains the same
dependency. On the frontend, API functions throw a new `UnauthorizedError` on `401`; `App` catches it
from every inventory and product call and returns to login with "Please log in again.".
`DeleteButton` and `ScannerPage` start sending the token. No schema change, no contract change, no
new dependency.

## Technical Context

**Language/Version**: Python 3.11+ (backend), TypeScript 5 + React 19 (frontend)

**Primary Dependencies**: FastAPI 0.165 (`fastapi.security.HTTPBearer`), SQLAlchemy, PyJWT 2.15
(all existing)

**Storage**: Existing `users` (read: does the id exist) and `food_items` (already has `user_id`)

**Testing**: pytest + FastAPI `TestClient` (`backend/tests/`); Vitest + Testing Library (`*.test.tsx`, `*.test.ts`)

**Target Platform**: Web (desktop and iPhone Safari)

**Project Type**: Web application (`backend/` + `frontend/`)

**Performance Goals**: One JWT decode and one primary-key lookup per request; not noticeable

**Constraints**: Contract is authoritative (401 body and header); token in memory only (saving it is
US-1-T-12); no schema change; no new dependency

**Scale/Scope**: One dependency + one pure helper in `auth.py`, one line on the products route;
one error class, small prop additions to three components, one sign-out path in `App.tsx`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Learning-first | One pure helper (`read_access_token`, ~8 lines) and one dependency (~8 lines); frontend change is one error class and one `if` per call site | Pass |
| II. Consistency | snake_case + type hints; `HTTPException` for errors; named exports in TS | Pass |
| III. Test before merge | Each guarded endpoint gets a 401 test and a happy path with a real token; the pure helper gets happy-path and edge-case tests (expired, wrong key, bad `sub`); every acceptance criterion gets a `US-1-T-11…` test | Pass |
| IV. Review before merge | One PR from `task/US-1-T-11`, `Closes #73` | Pass |
| V. Contract-driven | 401 status, body and `WWW-Authenticate` header copied from `docs/api-contract.md` → Auth; contract unchanged | Pass |
| VI. Issue/spec first | Issue #73 exists; task file `docs/tasks/sprint-2/US-1-T-11.md` is the first commit, tagged `US-1-T-11-base` | Pass (task file to be revised from this spec) |
| Quality 2: no unnecessary deps | `HTTPBearer` is part of FastAPI; PyJWT already approved | Pass |
| Quality 3: error handling | 401 per contract; frontend returns to login with a readable notice instead of a stuck error | Pass |
| Quality 4: env config | `SECRET_KEY` from the environment; a missing key raises, never falls back | Pass |
| Stop rule: schema change | None | Pass |

**Post-design re-check**: Pass. One existing test case asserts the old behavior this spec replaces
(see research R7); it is changed to the new behavior, not weakened, and the PR says so.

## Project Structure

### Documentation (this feature)

```text
specs/009-user-scoped-items/
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/auth-guard.md  # Phase 1
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
backend/
├── auth.py                     # + NOT_AUTHENTICATED_MESSAGE, read_access_token(),
│                               #   real get_current_user_id() (replaces the stub)
├── main.py                     # GET /products/{barcode} depends on get_current_user_id
└── tests/
    ├── test_auth_guard.py      # new: 401 cases, per-user items, cross-user 404
    ├── test_auth_token.py      # + read_access_token() tests
    ├── test_patch_item.py      # override get_current_user_id (tests other behavior)
    ├── test_items_batch.py     # same
    └── test_product_lookup.py  # same

frontend/src/
├── api.ts                      # + UnauthorizedError, deleteItem(); item functions throw it on 401
├── api.test.ts                 # + 401 → UnauthorizedError tests
├── services/productApi.ts      # getProduct throws UnauthorizedError on 401
├── components/DeleteButton.tsx       # + token, onUnauthorized props
├── components/MarkAsOpenedButton.tsx # + onUnauthorized prop
├── pages/ScannerPage.tsx       # + token, onUnauthorized props
├── App.tsx                     # one sign-out path for Log out and for 401
└── App.test.tsx                # + 401 → login tests; token on delete and lookup
```

**Structure Decision**: Existing web layout. The dependency stays in `backend/auth.py`, where the
stub is, so every route and every test override that already names `get_current_user_id` keeps
working. The frontend keeps today's per-component API calls and passes two props down rather than
moving calls into `App`, so the diff stays small.

## Complexity Tracking

No violations.
