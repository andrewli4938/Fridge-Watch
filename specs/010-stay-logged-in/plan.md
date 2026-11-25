# Implementation Plan: Stay Logged In Until You Log Out (US-1-T-12)

**Branch**: `task/US-1-T-12` | **Date**: 2026-11-24 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/010-stay-logged-in/spec.md` (issue #74)

## Summary

Frontend only. A new `frontend/src/lib/savedToken.ts` reads, saves and clears the access token in
`localStorage`, and never throws when the browser blocks storage. `App.tsx` starts with the saved
token (and signed in) when there is one, saves the token after a successful sign-in, and clears it
in the existing `signOut()`, which US-1-T-11 already calls for both "Log out" and every `401`. So an
expired saved token needs no new code path: the first `GET /items` gets `401` → `UnauthorizedError`
→ `signOut('Please log in again.')` → the saved token is cleared. No backend, contract or schema
change, and no new dependency.

## Technical Context

**Language/Version**: TypeScript 5 + React 19 (frontend only)

**Primary Dependencies**: Browser `localStorage` (Web Storage API, built in); existing `signOut()`,
`UnauthorizedError` and the sign-out `AbortController` from US-1-T-11

**Storage**: One `localStorage` key, `fridgewatch.accessToken`; no server storage

**Testing**: Vitest + Testing Library in jsdom (`*.test.ts`, `*.test.tsx`); jsdom provides `localStorage`

**Target Platform**: Web (desktop and iPhone Safari)

**Project Type**: Web application; only `frontend/` changes

**Performance Goals**: Opening the app with a saved token costs the same single `GET /items` as a
fresh sign-in

**Constraints**: Contract says the frontend treats the token as opaque, so the app never decodes it
or checks `exp` itself; no new dependency; preview mode unchanged

**Scale/Scope**: One ~25-line helper module with its own tests, about 6 changed lines in `App.tsx`,
one line in the shared test setup

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Learning-first | Three tiny functions, each a `try`/`catch` around one storage call; App change reuses `signOut()` | Pass |
| II. Consistency | camelCase, named exports, `@/` imports | Pass |
| III. Test before merge | The helper is pure logic: happy path plus edge cases (blocked storage, empty value). Every acceptance criterion gets a `US-1-T-12…` test | Pass |
| IV. Review before merge | One PR from `task/US-1-T-12`, `Closes #74` | Pass |
| V. Contract-driven | Token stays opaque; no endpoint or field changes; contract unchanged | Pass |
| VI. Issue/spec first | Issue #74 exists; task file `docs/tasks/sprint-2/US-1-T-12.md` is the first commit, tagged `US-1-T-12-base` | Pass (task file to be written from this spec) |
| Quality 2: no unnecessary deps | `localStorage` is a browser built-in | Pass |
| Quality 3: error handling | Blocked storage, damaged value and an unreachable server never show an error screen; a refused token lands on login | Pass |
| Quality 4: env config | Nothing new; the token is user data, not a secret in the repo | Pass |
| Stop rule: schema change | None | Pass |

**Post-design re-check**: Pass. The one rule this deliberately replaces is US-1-T-10/T-11's
"token in memory only", which those task files scoped to "until US-1-T-12"; the task file for this
task says so.

## Project Structure

### Documentation (this feature)

```text
specs/010-stay-logged-in/
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/saved-token.md  # Phase 1
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks (not created here)
```

### Source Code (repository root)

```text
frontend/src/
├── lib/savedToken.ts         # new: readSavedToken(), saveToken(), clearSavedToken()
├── lib/savedToken.test.ts    # new: helper tests, including blocked storage
├── App.tsx                   # start from the saved token; save on sign-in; clear in signOut()
├── App.test.tsx              # + reload / log out / expired / outage tests
└── test/setup.ts             # + clear localStorage after every test
```

**Structure Decision**: The storage calls live in one small module in `frontend/src/lib/` (next to
`formatDate.ts` and `reviewRows.ts`) so `App.tsx` never touches `localStorage` directly and the
"never throws" rule is tested once. `Login.tsx`, `LogoutButton.tsx`, `api.ts` and the backend do
not change.

## Complexity Tracking

No violations.
