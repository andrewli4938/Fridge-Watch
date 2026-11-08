# Feature Specification: Database and Items API

**Feature Branch**: `docs/002-database-and-items-api`

**Created**: 2026-11-07

**Status**: Draft

**Input**: User description: "Set up the PostgreSQL database with user and food item tables, seed a default test user, provide an auth stub, and expose POST /items, GET /items, and DELETE /items/{id} endpoints matching the team API contract."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Add a Food Item (Priority: P1)

A user sends a request to add a food item to their refrigerator inventory. The system stores the item and returns it with all contract fields.

**Why this priority**: Adding items is the foundational write operation. All other features (viewing, deleting) depend on items existing in the database.

**Independent Test**: Can be tested by sending an add-item request and verifying the response shape and that the item is persisted.

**Acceptance Scenarios**:

1. **Given** the app is running and the database is connected, **When** a request is made with only a name, **Then** an item is created with that name, category defaults to "unknown", optional fields are null, and the created item is returned.
2. **Given** the app is running, **When** a request is made with name, category, printed_expiration_date, opened_date, and shelf_life_days, **Then** all provided fields are stored and returned correctly.
3. **Given** a request with no name, **When** the request is received, **Then** the system rejects it with a validation error.

---

### User Story 2 - View Food Items (Priority: P2)

A user retrieves their list of refrigerator food items. The system returns all items belonging to the current user, each with the correct fields.

**Why this priority**: Viewing items is the primary read path and is required for the frontend to display the inventory.

**Independent Test**: Can be tested by retrieving items after adding one or more, confirming the list contains only the current user's items with correct field shapes.

**Acceptance Scenarios**:

1. **Given** a user has added food items, **When** they request their inventory, **Then** all their items are returned with all contract fields present.
2. **Given** a user has no items, **When** they request their inventory, **Then** an empty list is returned.
3. **Given** items belong to multiple users, **When** a user requests their inventory, **Then** only their own items are returned.

---

### User Story 3 - Delete a Food Item (Priority: P3)

A user removes a food item from their inventory. The system deletes the item and confirms removal.

**Why this priority**: Deletion is needed for inventory accuracy but depends on items already existing (P1 and P2 must work first).

**Independent Test**: Can be tested by adding an item, deleting it by ID, and confirming it no longer appears in the inventory.

**Acceptance Scenarios**:

1. **Given** an item belongs to the current user, **When** a delete request is made with that item's ID, **Then** the item is removed and a success response is returned.
2. **Given** an item ID that does not exist, **When** a delete request is made, **Then** a not-found response is returned.
3. **Given** an item that belongs to a different user, **When** the current user attempts to delete it, **Then** a not-found response is returned and the item is not deleted.

---

### Edge Cases

- What happens when the database is unavailable at startup?
- How does the system handle a duplicate test user seed on restart?
- What happens when optional date fields are malformed?
- How does the system respond if the item ID in a delete request is not a valid integer?

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST store food items persistently across application restarts.
- **FR-002**: System MUST associate every food item with a user so that users only see and manage their own items.
- **FR-003**: System MUST accept a food item with only a name provided; all other fields are optional.
- **FR-004**: System MUST default the category of a food item to "unknown" when not provided.
- **FR-005**: System MUST return all contract fields for every item in every response (id, name, category, printed_expiration_date, opened_date, shelf_life_days, effective_expiration_date, status).
- **FR-006**: System MUST reject an add-item request that is missing the required name field.
- **FR-007**: System MUST return only the current user's items when the inventory is requested.
- **FR-008**: System MUST remove a food item when a delete request is made for an item belonging to the current user.
- **FR-009**: System MUST return a not-found response when asked to delete an item that does not exist or belongs to another user.
- **FR-010**: System MUST have a default test user available on startup so that all endpoints can be exercised before real authentication is wired up.
- **FR-011**: System MUST expose a single function that provides the current user's identity, allowing the authentication mechanism to be replaced later without changing any endpoint code.

### Key Entities *(include if feature involves data)*

- **User**: A person with an account. Has a unique identifier and credentials. Each food item belongs to one user.
- **Food Item**: A single food entry in a user's refrigerator. Has a name, an optional category, optional expiration-related dates and durations, a calculated effective expiration date, and an expiration status label.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A teammate can clone the repo, follow setup instructions, and successfully connect to the database without errors.
- **SC-002**: Adding a food item with only a name succeeds and returns a response matching the team API contract in every field.
- **SC-003**: Retrieving the inventory returns only the current user's items, with no items from other users included.
- **SC-004**: Deleting an item by ID removes it such that it no longer appears in a subsequent inventory retrieval.
- **SC-005**: Attempting to delete an item that belongs to another user does not remove the item and returns a not-found response.
- **SC-006**: The authentication identity function can be replaced in one place without modifying any endpoint code.

## Assumptions

- Authentication is out of scope for this feature; a stub returning a fixed user ID of 1 is sufficient for Sprint 2.
- The expiration status ("fresh", "expiring_soon", "expired", "unknown") is calculated by a separate component owned by another team member; this feature returns "unknown" and null for effective_expiration_date until that component is available.
- Only one refrigerator per user is in scope for Sprint 2; multi-refrigerator support is a future sprint concern.
- Teammates will supply their own database credentials via a local environment file; no shared or cloud database is required for development.
- The category field is a free-form string constrained to "fridge", "freezer", or "unknown" per the contract; validation beyond defaulting to "unknown" is not in scope for this sprint.
