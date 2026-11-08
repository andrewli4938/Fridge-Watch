# Quickstart: Database and Items API

**Purpose**: Validate that the database connects and all three item endpoints work end-to-end.

## Prerequisites

- Python 3.12 installed
- PostgreSQL running locally
- Repository cloned

## Setup

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Copy the env template and fill in your Postgres credentials
cp .env.example .env
# Edit .env and set DATABASE_URL=postgresql://user:password@localhost/fridgewatch

# 3. Start the app (creates tables and seeds test user on startup)
uvicorn backend.main:app --reload
```

## Validation Scenarios

Open `http://localhost:8000/docs` in your browser to use the interactive API explorer, or run the commands below.

---

### Scenario 1 — Add a food item (name only)

**Expected**: Item created with category "unknown", all optional fields null, status "unknown".

```bash
curl -X POST http://localhost:8000/items \
  -H "Content-Type: application/json" \
  -d '{"name": "Leftover pasta"}'
```

**Expected response** (`201 Created`):
```jsonc
{
  "id": 1,
  "name": "Leftover pasta",
  "category": "unknown",
  "printed_expiration_date": null,
  "opened_date": null,
  "shelf_life_days": null,
  "effective_expiration_date": null,
  "status": "unknown"
}
```

---

### Scenario 2 — Add a food item (all fields)

```bash
curl -X POST http://localhost:8000/items \
  -H "Content-Type: application/json" \
  -d '{"name": "Milk", "category": "fridge", "printed_expiration_date": "2026-11-15", "opened_date": "2026-11-07", "shelf_life_days": 7}'
```

**Expected response** (`201 Created`): All fields returned as provided.

---

### Scenario 3 — View inventory

```bash
curl http://localhost:8000/items
```

**Expected response** (`200 OK`): Array containing the items added above. Empty array `[]` if none exist.

---

### Scenario 4 — Delete an item

```bash
curl -X DELETE http://localhost:8000/items/1
```

**Expected response**: `204 No Content` (no body).

Follow up with `GET /items` — the deleted item should no longer appear.

---

### Scenario 5 — Delete a non-existent item

```bash
curl -X DELETE http://localhost:8000/items/9999
```

**Expected response**: `404 Not Found`.

---

### Scenario 6 — Add item without name (validation error)

```bash
curl -X POST http://localhost:8000/items \
  -H "Content-Type: application/json" \
  -d '{}'
```

**Expected response**: `422 Unprocessable Entity`.

---

## Running Automated Tests

```bash
pytest backend/tests -v
```

All tests should pass without a live Postgres connection (tests use SQLite in-memory).
