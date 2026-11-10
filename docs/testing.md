# FridgeWatch — Testing Rules

## Backend Testing (Required — Automated)

### Framework
- Use **pytest** for all backend tests
- Tests live in `backend/tests/`
- Test files are named `test_<module>.py`

### What to Test

| Code Type | Minimum Requirement | Example |
|---|---|---|
| API endpoint | 1 happy-path test per endpoint | POST /items with valid data returns 201 and the created item |
| Pure business logic | 1 happy-path + 1 edge case | `calculate_status()` with valid dates; with all-null dates |
| Auth utilities | 1 test for register, 1 for login | Register with valid email; login with correct credentials returns token |

### How to Write Backend Tests

Use FastAPI's `TestClient` for endpoint tests:

```python
from fastapi.testclient import TestClient
from main import app

client = TestClient(app)

def test_create_item():
    response = client.post("/items", json={
        "name": "Milk",
        "printed_expiration_date": "2026-11-01"
    })
    assert response.status_code == 201
    data = response.json()
    assert data["name"] == "Milk"
    assert "id" in data

def test_create_item_missing_name():
    response = client.post("/items", json={})
    assert response.status_code == 422  # Validation error
```

Use plain pytest for pure function tests:

```python
from expiration import calculate_status
from datetime import date

def test_fresh_item():
    status = calculate_status(
        printed_expiration_date=date(2026, 12, 1),
        opened_date=None,
        shelf_life_days=None,
        today=date(2026, 10, 26)
    )
    assert status == "fresh"

def test_unknown_when_no_dates():
    status = calculate_status(
        printed_expiration_date=None,
        opened_date=None,
        shelf_life_days=None,
        today=date(2026, 10, 26)
    )
    assert status == "unknown"
```

### Running Tests
```bash
cd backend
pytest tests/ -v
```

## Frontend Testing

From Sprint 3, every acceptance criterion of a graded task needs a committed, automated test, frontend included (CSE 115A Sprint Task Specifications). Name each test starting with the task ID. Until the team adds a frontend test runner, the manual checklist below is in addition to, not instead of, automated tests.

### Manual Testing Checklist (in addition)

Before marking a frontend task as done, verify:

- [ ] Component renders without console errors
- [ ] User input works as expected (typing, clicking, form submission)
- [ ] API calls fire correctly (check browser Network tab)
- [ ] Success responses display correct data
- [ ] Error responses show a user-friendly message (not a blank screen or unhandled error)
- [ ] Page looks reasonable on both desktop and mobile widths

### How to Verify API Integration

1. Open browser DevTools → Network tab
2. Perform the action (e.g., add an item)
3. Verify the request URL, method, and body match [api-contract.md](api-contract.md)
4. Verify the response matches expected shape

### Frontend test runner

The frontend has no test runner yet. Adding Vitest + React Testing Library is a new dev dependency, so it needs team agreement; whoever owns the first frontend task this sprint sets it up in that task.
