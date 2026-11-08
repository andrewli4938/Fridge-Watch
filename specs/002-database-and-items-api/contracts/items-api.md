# Items API Contract

> This contract is derived from and must agree with [`docs/api-contract.md`](../../../docs/api-contract.md).
> If anything here conflicts with the shared contract, update the shared contract first and announce it in the group chat.

## Item Response Shape

Every endpoint that returns an item or list of items uses this shape:

```jsonc
{
  "id": 1,
  "name": "Leftover pasta",
  "category": "fridge",                        // "fridge" | "freezer" | "unknown"
  "printed_expiration_date": null,             // ISO 8601 date string or null
  "opened_date": "2026-10-24",                 // ISO 8601 date string or null
  "shelf_life_days": 5,                        // positive integer or null
  "effective_expiration_date": "2026-10-29",   // ISO 8601 date string or null
  "status": "expiring_soon"                    // "fresh" | "expiring_soon" | "expired" | "unknown"
}
```

## Endpoints

### POST /items

**Purpose**: Add a food item to the current user's inventory.

**Request body** (JSON):

| Field | Required | Type | Notes |
|---|---|---|---|
| name | ✅ | string | Non-empty |
| category | ❌ | string | Defaults to "unknown" |
| printed_expiration_date | ❌ | string (YYYY-MM-DD) | null if omitted |
| opened_date | ❌ | string (YYYY-MM-DD) | null if omitted |
| shelf_life_days | ❌ | integer | null if omitted |

**Success response**: `201 Created` — the created Item object.

**Error responses**:
- `422 Unprocessable Entity` — `name` is missing or invalid.

---

### GET /items

**Purpose**: Retrieve all food items belonging to the current user.

**Request**: No body, no query parameters.

**Success response**: `200 OK` — array of Item objects (empty array if none).

---

### DELETE /items/{id}

**Purpose**: Remove a food item by ID.

**Path parameter**: `id` — integer ID of the item to delete.

**Success response**: `204 No Content` — no body.

**Error responses**:
- `404 Not Found` — item does not exist, or belongs to a different user.
