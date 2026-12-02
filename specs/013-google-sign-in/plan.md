# Implementation Plan: Sign in with Google (US-1-T-15)

**Branch**: `task/US-1-T-15` | **Date**: 2026-11-28 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/013-google-sign-in/spec.md`

## Summary

**Backend.** Add `POST /auth/google`.
- It takes `{"credential": "<Google ID token>"}` and checks the token with `google-auth`'s `id_token.verify_oauth2_token`, against `GOOGLE_CLIENT_ID`. It requires `email_verified`.
- It finds the user by the normalized email, or creates one with `name` from the token and `password_hash = NULL`.
- It returns the same `{access_token, token_type}` as `POST /auth/login`, from the existing `create_access_token`.
- `/auth/login` treats a `NULL` hash as a wrong password.
- Migration `0006` drops `NOT NULL` on `users.password_hash` on PostgreSQL only. The model becomes `nullable=True`.

**Frontend.** A `GoogleSignInButton` loads Google Identity Services (a script, not an npm package) and renders Google's "Continue with Google" button.
- It shows only when `VITE_GOOGLE_CLIENT_ID` is set; that variable is the flag.
- `App.tsx` sends the credential to a new `googleSignIn()` in `api.ts`, then saves the token through the same path as email sign-in.

**Contract.** `docs/api-contract.md` gets the request field and the `401` row for `POST /auth/google`, in this PR (the user's choice).

## Technical Context

**Language/Version**: Python 3.11+ with FastAPI and SQLAlchemy 2 (backend); TypeScript 5 and React 19 (frontend)

**Primary Dependencies**: **New, needs team approval in PR review:** `google-auth` and `requests` (its HTTP transport for fetching Google's signing keys). Existing: PyJWT (our own token), pwdlib. Frontend: no new npm package; Google Identity Services is loaded from `https://accounts.google.com/gsi/client` at runtime.

**Storage**: PostgreSQL (Supabase) in deployment, SQLite locally and in tests. `users.password_hash` becomes nullable.

**Testing**: pytest with FastAPI `TestClient` (`backend/tests/`), with `verify_oauth2_token` monkeypatched so no test calls Google. Vitest with Testing Library, with a stub `window.google` (`*.test.tsx`).

**Target Platform**: The deployed site (Vercel frontend, Render backend) and the installed iPhone app

**Project Type**: Web application (frontend and backend)

**Performance Goals**: N/A. One request per Google sign-in; `google-auth` caches Google's public keys.

**Constraints**:
- No secrets in code: `GOOGLE_CLIENT_ID` and `VITE_GOOGLE_CLIENT_ID` come from the environment.
- The feature is invisible when it is not configured.
- `/auth/login` messages and timing stay the same.
- No edits to `frontend/src/components/ui/`.

**Scale/Scope**: 1 endpoint, 1 migration, 1 component, and wiring on 2 pages and App

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Learning-first | Verification is a single library call; our code only does find-or-create and the null-hash check. The GIS loader is about 30 lines. | Pass |
| II. Consistency, file ownership | Andrew owns the sign-in and create-account pages and this endpoint (sprint plan). `App.tsx` and the page files overlap PR #115 (also Andrew's). | Pass |
| III. Test before merge | The new endpoint gets pytest tests for success and each refusal. The migration gets a test. Frontend acceptance criteria get Vitest tests. | Pass |
| IV. Review before merge | One task, one PR, `Closes #114`. If the feature is cut at the freeze, the PR is not approved. | Pass |
| V. Contract-driven | The contract is updated in this PR, **not in a separate PR first** (user's choice, 2026-11-28). It must still be announced in the group chat before it is committed. | **Justified deviation** (see Complexity Tracking) |
| VI. Spec first | Issue #114. The task file is the first commit on `task/US-1-T-15`, tagged `-base`. | Pass |
| Quality: no unnecessary dependencies | `google-auth` and `requests` are new. They are justified in research R1 and need team approval in review. | **Needs team OK** |
| Quality: env config | Client IDs come from env vars and are documented in `.env.example` files. | Pass |
| AGENTS: schema change | Making `password_hash` nullable is a schema change. The user approved the approach on 2026-11-28 (Postgres `ALTER`, SQLite skipped). Take a `pg_dump` before running it on Supabase. | Pass (approved) |

**Post-design re-check**: no new violations. See [research.md](research.md) R1–R7.

## Project Structure

### Documentation (this feature)

```text
specs/013-google-sign-in/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── auth-google.md    # request/response for POST /auth/google + frontend pieces
└── tasks.md              # /speckit-tasks
```

### Source Code (repository root)

```text
backend/
├── requirements.txt              # + google-auth, requests
├── .env.example                  # + GOOGLE_CLIENT_ID (new file if missing)
├── auth.py                       # + verify_google_credential(); verify_password handles None
├── main.py                       # + GoogleSignInRequest, POST /auth/google; login null-hash check
├── models.py                     # password_hash nullable=True
├── migrations/runner.py          # + 0006 (PostgreSQL only)
└── tests/
    ├── test_auth_google.py       # NEW
    ├── test_auth_login.py        # + Google-only account refused
    └── test_database_migrations.py  # + 0006 is a no-op on SQLite and is recorded once

frontend/
├── .env.example                  # + VITE_GOOGLE_CLIENT_ID
└── src/
    ├── api.ts                    # + googleSignIn(credential)
    ├── api.test.ts
    ├── components/GoogleSignInButton.tsx       # NEW
    ├── components/GoogleSignInButton.test.tsx  # NEW
    ├── App.tsx                   # wires onGoogleCredential into Login/Register
    ├── App.test.tsx
    ├── pages/Login.tsx           # optional googleButton slot + "or" divider
    └── pages/Register.tsx        # same

docs/api-contract.md              # POST /auth/google request field + 401 row
```

**Structure Decision**: This uses the existing web-app layout. Backend logic stays in `auth.py` (pure helpers) and `main.py` (route), as login does.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Contract and schema change ship in the task PR instead of their own PR first | The feature may be cut at today's freeze. One PR keeps it all-or-nothing: if it is not approved, nothing half-lands. | A separate contract PR would merge a contract for an endpoint that may never exist. |
| Two new Python dependencies | Checking Google's RS256 signature, its rotating keys, and the `aud`, `iss` and `exp` claims by hand is security-sensitive code that is hard to explain. | PyJWT with `PyJWKClient` would still need the `cryptography` extra plus hand-written issuer and audience checks (research R1). |
