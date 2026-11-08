# Tasks: Database and Items API

**Input**: Design documents from `specs/002-database-and-items-api/`

**Prerequisites**: [spec.md](spec.md) · [plan.md](plan.md) · [data-model.md](data-model.md) · [contracts/items-api.md](contracts/items-api.md) · [quickstart.md](quickstart.md)

**GitHub Issues**: #24 (Task 1) · #25 (Task 2) · #26 (Task 3) · #27 (Task 4) · #28 (Task 5) · #29 (Task 6) · #30 (Task 7)

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no shared dependencies)
- **[Story]**: Which user story this task serves (US1 = Add item, US2 = View items, US3 = Delete item)

---

## Phase 1: Setup (Shared Infrastructure) — closes #24

**Purpose**: Get Postgres connected and the FastAPI project ready for all teammates.

- [ ] T001 Add `python-dotenv`, `psycopg2-binary`, `sqlalchemy` to `requirements.txt`
- [ ] T002 Create `.env.example` at repo root with `DATABASE_URL=postgresql://user:password@localhost/fridgewatch`
- [ ] T003 Verify `.env` is listed in `.gitignore` (add it if missing)
- [ ] T004 Update `backend/database.py` to load `.env` via `python-dotenv`, create `engine` and `SessionLocal`, define `Base`, and export `get_db()` session dependency — raises a clear error if `DATABASE_URL` is missing

**Checkpoint**: `uvicorn backend.main:app --reload` starts without errors and connects to Postgres. `.env.example` exists. `.env` is gitignored. *(Closes #24)*

---

## Phase 2: Foundational (Blocking Prerequisites) — closes #25, #26, #27

**Purpose**: Data models and auth stub that every endpoint depends on. Must be complete before any endpoint work.

**⚠️ CRITICAL**: No endpoint task can begin until this phase is complete.

- [ ] T005 Define `User` model in `backend/models.py` with columns: `id` (integer PK auto-increment), `email` (string, unique, not null), `password_hash` (string, not null); use `Base` from `backend/database.py`
- [ ] T006 [P] Define `FoodItem` model in `backend/models.py` with columns: `id` (integer PK auto-increment), `user_id` (integer FK → `users.id`, not null), `name` (string, not null), `category` (string, not null, default `"unknown"`), `printed_expiration_date` (date, nullable), `opened_date` (date, nullable), `shelf_life_days` (integer, nullable), `created_at` (datetime, not null, server default `now()`); use `Base` from `backend/database.py`
- [ ] T007 Update `backend/main.py` startup to call `Base.metadata.create_all(bind=engine)` so both tables are created when the app starts *(Closes #25)*
- [ ] T008 Update `backend/main.py` startup to seed a `User` with `id=1` if one does not already exist — must not crash on restart if the user is already there *(Closes #26)*
- [ ] T009 Create `backend/auth.py` with a single function `get_current_user_id() -> int` that returns `1`; add a module-level comment: "Andrew: replace the body of get_current_user_id() with real JWT logic when login is ready" *(Closes #27)*

**Checkpoint**: App starts, both tables exist in Postgres, a user with `id=1` is present, and `get_current_user_id()` returns `1`. *(Closes #25, #26, #27)*

---

## Phase 3: User Story 1 — Add a Food Item (Priority: P1) 🎯 MVP — closes #28

**Goal**: A caller can POST a food item with just a name and get back a correctly shaped response.

**Independent Test**: Send `POST /items` with `{"name": "Leftover pasta"}` → expect `201` with all contract fields present, `category` = `"unknown"`, optional fields `null`, `status` = `"unknown"`.

### Implementation

- [ ] T010 [US1] Create Pydantic request schema `ItemCreate` in `backend/main.py` (or a new `backend/schemas.py`) with fields: `name: str` (required), `category: str = "unknown"`, `printed_expiration_date: date | None = None`, `opened_date: date | None = None`, `shelf_life_days: int | None = None`
- [ ] T011 [US1] Create Pydantic response schema `ItemResponse` in the same file with all contract fields: `id`, `name`, `category`, `printed_expiration_date`, `opened_date`, `shelf_life_days`, `effective_expiration_date: date | None`, `status: str`; configure with `model_config = ConfigDict(from_attributes=True)`
- [ ] T012 [US1] Implement `POST /items` in `backend/main.py`: accept `ItemCreate` body, use `get_current_user_id()` for `user_id`, save a new `FoodItem` row, return `ItemResponse` with `effective_expiration_date=None` and `status="unknown"`, status code `201`; use `Depends(get_db)` for the session

**Checkpoint**: `POST /items` with only `name` returns `201` and a JSON body matching the contract. *(Closes #28)*

---

## Phase 4: User Story 2 — View Food Items (Priority: P2) — closes #29

**Goal**: A caller can GET all items belonging to the current user as a list.

**Independent Test**: After adding one item, `GET /items` returns a list containing that item with all contract fields. With no items, returns `[]`.

### Implementation

- [ ] T013 [US2] Try to import `calculate_status` and `calculate_effective_expiration_date` from `backend/expiration.py`; if the import fails, define local fallback functions that return `"unknown"` and `None` respectively — wrap in a `try/except ImportError` block with an inline comment explaining the fallback
- [ ] T014 [US2] Implement `GET /items` in `backend/main.py`: query all `FoodItem` rows where `user_id == get_current_user_id()`, apply the status/expiration functions from T013 to build each `ItemResponse`, return the list; use `Depends(get_db)`

**Checkpoint**: `GET /items` returns a JSON array of items with all contract fields. Returns `[]` when the user has no items. *(Closes #29)*

---

## Phase 5: User Story 3 — Delete a Food Item (Priority: P3) — closes #30

**Goal**: A caller can DELETE an item by ID and it is permanently removed.

**Independent Test**: Add an item, delete it by ID → `204`. `GET /items` no longer includes it. Delete a non-existent ID → `404`.

### Implementation

- [ ] T015 [US3] Implement `DELETE /items/{item_id}` in `backend/main.py`: query `FoodItem` where `id == item_id` AND `user_id == get_current_user_id()`; if not found return `404 Not Found`; if found delete the row and return `204 No Content`; use `Depends(get_db)`

**Checkpoint**: Delete an existing item → `204`, item gone from `GET /items`. Delete missing or other-user item → `404`. *(Closes #30)*

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Verify contract compliance, add pytest coverage, and hand off cleanly to teammates.

- [ ] T016 [P] Write `backend/tests/test_items.py` with pytest + FastAPI `TestClient` using SQLite in-memory: happy-path tests for `POST /items`, `GET /items`, `DELETE /items/{id}`; edge-case tests for missing `name` (422), delete non-existent id (404), delete other-user item (404)
- [ ] T017 Verify every response field matches `docs/api-contract.md` exactly — no extra or missing fields
- [ ] T018 [P] Update `README.md` (or confirm it already covers): how to copy `.env.example`, install requirements, and run `uvicorn backend.main:app --reload`
- [ ] T019 Run the quickstart scenarios in [quickstart.md](quickstart.md) manually and confirm all pass

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 — **blocks all endpoint work**
- **Phase 3 (US1 — POST)**: Depends on Phase 2
- **Phase 4 (US2 — GET)**: Depends on Phase 2; can start in parallel with Phase 3
- **Phase 5 (US3 — DELETE)**: Depends on Phase 2; can start in parallel with Phases 3 & 4
- **Phase 6 (Polish)**: Depends on Phases 3, 4, and 5

### Within Each Phase

- T005 and T006 can run in parallel (different model classes in the same file — coordinate to avoid conflicts)
- T010 and T011 can run in parallel (schemas only)
- T013 must complete before T014

### Parallel Opportunities

```
Phase 1 → Phase 2 (T005 ∥ T006) → Phase 3 ∥ Phase 4 ∥ Phase 5 → Phase 6
```

---

## Implementation Strategy

### MVP First (User Story 1 — POST /items)

1. Complete Phase 1 (Setup)
2. Complete Phase 2 (Foundational — models + seed + auth stub)
3. Complete Phase 3 (POST /items)
4. **STOP and VALIDATE**: hit `POST /items`, confirm `201` and correct JSON shape
5. Teammates can now add items for their frontend work

### Incremental Delivery

1. Phase 1 + 2 → database ready, teammates can clone and connect
2. Phase 3 → `POST /items` works, Donovan's frontend can add items
3. Phase 4 → `GET /items` works, inventory list page can fetch real data
4. Phase 5 → `DELETE /items/{id}` works, Jennifer's delete button is live
5. Phase 6 → tests pass, README updated, ready to merge

---

## Notes

- `[P]` tasks touch different files or have no shared state — safe to work on simultaneously
- Each phase closes one or more GitHub issues — link the PR with `Closes #NN`
- `get_current_user_id()` must be used via `Depends(...)` in every endpoint so Andrew can swap it without touching endpoint code
- Do not hardcode `DATABASE_URL` anywhere — always read from the environment
- `effective_expiration_date` and `status` return `null` / `"unknown"` until `backend/expiration.py` is merged by Andrew
