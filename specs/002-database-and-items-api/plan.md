# Implementation Plan: Database and Items API

**Branch**: `docs/002-database-and-items-api` | **Date**: 2026-11-07 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/002-database-and-items-api/spec.md`

## Summary

Provide the persistent data layer and three REST endpoints — POST /items, GET /items, DELETE /items/{id} — that the frontend and teammates depend on. A database connection module and SQLAlchemy ORM models are created first; a fixed-user auth stub lets all endpoints work immediately while Andrew wires up real login.

## Technical Context

**Language/Version**: Python 3.12

**Primary Dependencies**: FastAPI, SQLAlchemy (ORM), psycopg2-binary (Postgres driver), python-dotenv

**Storage**: PostgreSQL — `users` and `food_items` tables

**Testing**: pytest with FastAPI TestClient; SQLite in-memory for tests (avoids needing a live Postgres in CI)

**Target Platform**: Linux server (local dev), same machine as frontend dev server

**Project Type**: Web service (REST API backend)

**Performance Goals**: Adequate for a class demo — no specific throughput target

**Constraints**: Must not block teammates; auth stub must be swappable in one place; no hardcoded credentials

**Scale/Scope**: Single-user demo scope (user_id = 1); multi-refrigerator support is a future sprint

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Learning-First | Plan is broken into small, explainable steps; student must understand every line before merging | ✅ |
| II. Code Consistency | snake_case for all Python functions/variables; PascalCase for ORM model classes; type hints on all signatures | ✅ |
| III. Test Before Merge | Happy-path pytest for POST, GET, DELETE; edge-case tests for 404 and wrong-user delete | ✅ |
| IV. Review Before Merge | PR required; at least one teammate reviews before merge | ✅ |
| V. Contract-Driven | All field names and endpoint paths taken directly from `docs/api-contract.md`; no changes needed | ✅ |
| VI. Issue-Tracked | 7 task issues (#24–#30) exist; each PR will close one issue | ✅ |

No violations — Complexity Tracking section omitted.

## Project Structure

### Documentation (this feature)

```text
specs/002-database-and-items-api/
├── plan.md           ← this file
├── research.md       ← Phase 0 (skipped — no unknowns)
├── data-model.md     ← Phase 1
├── quickstart.md     ← Phase 1
├── contracts/        ← Phase 1
│   └── items-api.md
└── tasks.md          ← Phase 2 (/speckit-tasks)
```

### Source Code (repository root)

```text
backend/
├── database.py        ← SQLAlchemy engine + session (already exists)
├── models.py          ← User and FoodItem ORM models (to be written)
├── auth.py            ← get_current_user_id() stub (to be written)
├── main.py            ← FastAPI app + startup + item endpoints (to be extended)
└── tests/
    └── test_items.py  ← pytest for POST, GET, DELETE /items

.env.example           ← DATABASE_URL placeholder (to be added to repo root)
.env                   ← local credentials (gitignored, not committed)
requirements.txt       ← dependency list (to be updated)
```

**Structure Decision**: Single backend project following the existing layout. No new directories needed; all files land directly in `backend/`.
