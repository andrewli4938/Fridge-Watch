# Implementation Plan: Name at Sign-up and Account Screen Tidy-up (US-1-T-14)

**Branch**: `task/US-1-T-14` | **Date**: 2026-11-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/012-signup-name-auth-screens/spec.md`

## Summary

This change is frontend only. It has three parts:

- **Name at sign-up.** The create-account screen gets an optional Name field. Its value is sent as typed in the `POST /auth/register` body, and the server already trims it and stores blank as `null` (US-1-T-13).
- **Account screens.** Sign-in and create-account show the welcome page's logo and name, a **Back** action to the welcome page, and 16px inputs so iPhone Safari does not zoom. They also get the right `autoComplete` hints.
- **Log out.** The standalone Log out button becomes an **Account** menu in the top bar, built from Base UI's `Menu`, which is already a dependency. Choosing Log out signs out the same way as today, then shows the welcome page instead of sign-in. Where a refused token (401) lands is unchanged and stays with Rin's task.

## Technical Context

**Language/Version**: TypeScript 5 and React 19 (frontend only)

**Primary Dependencies**: `@base-ui/react` 1.9 (already installed; `Menu` for the Account menu), `lucide-react` icons (already installed), the existing generated `Button`

**Storage**: N/A. No schema change; `users.name` already exists from US-1-T-13.

**Testing**: Vitest with Testing Library and jsdom (`*.test.tsx`, `api.test.ts`)

**Target Platform**: A mobile web app, first iPhone Safari and the installed home-screen app; desktop browsers also work

**Project Type**: Web application (React frontend and FastAPI backend; only the frontend changes)

**Performance Goals**: N/A. There are no new requests, apart from `name` added to the existing register body.

**Constraints**:
- Must match `docs/api-contract.md`, which already has optional `name` on `POST /auth/register`.
- No new dependency.
- Do not edit `frontend/src/components/ui/`.
- Controls at least 44px tall and no horizontal scroll at 390 × 844.

**Scale/Scope**: 2 pages, 1 new component, 1 removed component, App wiring, and an `api.ts` change

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Learning-first | Small pieces: one new prop per page, one ~30-line menu component, and one changed line in `signOut`. Base UI's `Menu` replaces hand-written focus, Escape and outside-click code that would be harder to explain. | Pass |
| II. Consistency, file ownership | Named exports, PascalCase components, camelCase props. Andrew owns the sign-in and create-account pages (sprint plan). `App.tsx` `signOut` is shared with Rin's session task; only the Log out branch changes, so coordinate before merging. | Pass (coordinate with Rin) |
| III. Test before merge | Each acceptance criterion gets a `US-1-T-14` test. No backend code changes. | Pass |
| IV. Review before merge | One task, one PR, `Closes #113`. | Pass |
| V. Contract-driven | Uses `name` on `POST /auth/register` exactly as the contract states. No contract change. | Pass |
| VI. Issue-tracked, spec first | Issue #113 exists. The task file is the first commit on `task/US-1-T-14` and is tagged `US-1-T-14-base`; this spec folder is committed after it. | Pass |
| Quality: no new dependencies | `@base-ui/react` and `lucide-react` are already in `package.json`. | Pass |

**Post-design re-check**: still passes. Existing tests that change are listed in [research.md](research.md#r5-existing-tests-that-change). They change because the specified behavior changes (Log out moves into a menu and lands on welcome), not to make failing code pass, and none of their assertions get weaker.

## Project Structure

### Documentation (this feature)

```text
specs/012-signup-name-auth-screens/
├── plan.md              # This file
├── research.md          # Phase 0
├── data-model.md        # Phase 1
├── quickstart.md        # Phase 1
├── contracts/
│   └── account-ui.md    # Phase 1: component props, accessible names, register body
└── tasks.md             # Phase 2 (/speckit-tasks, not created here)
```

### Source Code (repository root)

```text
frontend/src/
├── api.ts                        # registerUser(email, password, name) sends name
├── api.test.ts                   # + US-1-T-14 register-body tests
├── App.tsx                       # passes name and onBack; AccountMenu in header; Log out → welcome
├── App.test.tsx                  # + US-1-T-14 tests; logout helpers updated (see research R5)
├── components/
│   ├── AccountMenu.tsx           # NEW: "Account" trigger + menu with "Log out"
│   ├── AccountMenu.test.tsx      # NEW
│   └── LogoutButton.tsx          # REMOVED (only App used it)
└── pages/
    ├── Login.tsx                 # logo and brand, Back, 16px inputs, autocomplete
    ├── Login.test.tsx            # + US-1-T-14 tests
    ├── Register.tsx              # + optional Name field, logo and brand, Back, 16px inputs
    └── Register.test.tsx         # + US-1-T-14 tests
```

**Structure Decision**: This uses the existing web-app layout and changes only `frontend/src/`. No backend, database, `components/ui/` or `index.css` theme changes.

## Complexity Tracking

No violations.
