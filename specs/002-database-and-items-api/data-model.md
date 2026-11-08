# Data Model: Database and Items API

**Feature**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md)

## Entities

### User

Represents a registered person with access to their own food inventory.

| Field | Type | Constraints |
|---|---|---|
| id | integer | primary key, auto-increment |
| email | string | unique, not null |
| password_hash | string | not null |

**Relationships**: One User has many FoodItems.

---

### FoodItem

Represents a single food entry in a user's refrigerator.

| Field | Type | Constraints | Notes |
|---|---|---|---|
| id | integer | primary key, auto-increment | |
| user_id | integer | foreign key → users.id, not null | Scopes the item to its owner |
| name | string | not null | Required on creation |
| category | string | not null, default "unknown" | "fridge" \| "freezer" \| "unknown" |
| printed_expiration_date | date | nullable | Optional; set by user |
| opened_date | date | nullable | Optional; set by user |
| shelf_life_days | integer | nullable | Optional; used by expiration calculation |
| created_at | datetime | not null, default now | Set automatically on insert |

**Computed fields** (not stored — returned by GET /items):

| Field | Source |
|---|---|
| effective_expiration_date | Calculated by `backend/expiration.py` (Andrew's); returns null until available |
| status | Calculated by `backend/expiration.py`; returns "unknown" until available |

**Relationships**: Many FoodItems belong to one User.

---

## Validation Rules

- `name` must be a non-empty string; requests missing `name` are rejected with a 422 response.
- `category` is accepted only as "fridge", "freezer", or "unknown"; defaults to "unknown" when omitted.
- `printed_expiration_date` and `opened_date` must be valid ISO 8601 date strings (YYYY-MM-DD) when provided.
- `shelf_life_days` must be a positive integer when provided.

## State Transitions

FoodItems have no lifecycle state machine. They are created (POST), read (GET), or permanently deleted (DELETE). There is no soft-delete or archived state in Sprint 2.
