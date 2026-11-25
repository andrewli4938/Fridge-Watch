# Feature Specification: Only Show Each User Their Own Fridge (US-1-T-11)

**Feature Branch**: `task/US-1-T-11`

**Created**: 2026-11-24

**Status**: Draft

**Input**: User description: "We are going to be implementing issue #73" — "Replace the `get_current_user_id()` stub with token checks so two users see only their own items, item and product requests without a valid token get 401, and the app returns to login with "Please log in again." on a 401. Depends on US-1-T-10."

**Source**: GitHub issue #73 (task US-1-T-11), part of story #47 (US-1.1: User Register, Login, Logout). Depends on US-1-T-10 (#72, login, `specs/005-user-login/`), which gives the app an access token at sign-in.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - My fridge is mine alone (Priority: P1)

Sam and Alex each have an account. Sam signs in and adds milk; Alex signs in and adds eggs. Sam's inventory shows only the milk and Alex's shows only the eggs. Neither can mark the other's food as opened or delete it, even by guessing its number.

**Why this priority**: Today every signed-in person shares one inventory, so login protects nothing. Separate fridges are the reason accounts exist.

**Independent Test**: Register two accounts, add a different item with each, and confirm each account's inventory lists only its own item, and that one account's attempt to change or delete the other's item is refused as "not found" with the item left as it was.

**Acceptance Scenarios**:

1. **Given** Sam and Alex each added food, **When** Sam loads the inventory, **Then** only Sam's food is listed; **When** Alex loads it, only Alex's food is listed.
2. **Given** Sam is signed in, **When** Sam adds one item or saves several reviewed rows at once, **Then** every new item belongs to Sam and appears in Sam's inventory only.
3. **Given** an item that belongs to Sam, **When** Alex tries to mark it opened or delete it, **Then** the system answers "Item not found" and Sam's item is unchanged.
4. **Given** Sam is signed in, **When** Sam deletes an item or scans a barcode, **Then** the app sends Sam's sign-in proof with that request, as it already does for loading, adding, marking opened and saving reviewed rows.

---

### User Story 2 - Requests without valid sign-in are refused (Priority: P1)

Anyone who calls the inventory or product lookup without a valid sign-in proof (none at all, a made-up one, one signed by someone else, or one that has expired) is refused with "Not authenticated" and nothing is read or changed. Registering and signing in still work without one.

**Why this priority**: Without this, anyone can read or change any fridge by skipping the login screen.

**Independent Test**: Call each inventory and product request with no token, a garbage token, a token signed with a different key and an expired token, and confirm each is refused with the contract's "Not authenticated" answer and that no item is created; then confirm register and login still succeed with no token.

**Acceptance Scenarios**:

1. **Given** no sign-in proof, **When** someone lists, adds, batch-saves, marks opened or deletes items, or looks up a product, **Then** the system refuses with "Not authenticated" and asks for a bearer token.
2. **Given** a proof that is malformed, signed with a different key, or expired, **When** it is sent with any of those requests, **Then** the same refusal is returned.
3. **Given** a refused request that tried to add food, **When** the inventory is checked afterwards, **Then** no new item exists.
4. **Given** no sign-in proof, **When** someone registers or signs in, **Then** those still work.

---

### User Story 3 - The app sends me back to login when my sign-in stops working (Priority: P2)

Sam has been signed in for a long time and the sign-in has expired. The next time the app loads the inventory, adds or changes food, scans a barcode or saves reviewed rows, the server refuses it. Instead of an error stuck on the screen, the app returns Sam to the login page with "Please log in again." After signing in again, Sam is back on the inventory.

**Why this priority**: Users would otherwise see confusing errors after the token expires (24 hours). It depends on Story 2 being in place.

**Independent Test**: Sign in, make the server refuse the next inventory request as "Not authenticated", and confirm the login page appears with "Please log in again."; sign in again and confirm the inventory loads with the new sign-in.

**Acceptance Scenarios**:

1. **Given** Sam is signed in, **When** loading the inventory is refused as not authenticated, **Then** the login page shows "Please log in again." and the app no longer holds the old sign-in.
2. **Given** Sam is signed in, **When** adding food, marking food opened, deleting food, looking up a scanned barcode or saving reviewed rows is refused as not authenticated, **Then** the login page shows "Please log in again."
3. **Given** the app returned Sam to login this way, **When** Sam signs in again, **Then** the inventory is shown and later requests use the new sign-in, not the old one.
4. **Given** a request fails for any other reason (server down, item not found, bad input), **When** the error is shown, **Then** it stays on the current screen with its current message; Sam is not sent to login.

---

### Edge Cases

- A sign-in proof for an account that no longer exists (for example after the database was reset) is refused the same way as an invalid one; it never creates food for a missing account.
- The authorization header in the wrong form (for example missing the word "Bearer", or "Bearer" with nothing after it) is refused like a missing one.
- An expired proof is refused even though it was once valid and correctly signed.
- Food that was saved before this change (all stored under account 1 by the old placeholder) stays with account 1; it is not moved or deleted.
- Several requests refused at once (for example the inventory load and a delete) still lead to one login page with one "Please log in again." notice.
- On the review screen, a save refused as not authenticated returns to login like every other screen, and the reviewed rows are discarded; the user scans again after signing in. This is an accepted limit: a 24-hour sign-in rarely expires mid-review.
- Dev preview mode (no server configured) keeps working with no sign-in proof.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST require a valid sign-in proof on every inventory request (list, add, batch save, mark opened, delete) and on product lookup.
- **FR-002**: A valid sign-in proof is one issued by this system's login, signed with its secret key, not expired, and naming an existing account; anything else MUST be refused.
- **FR-003**: A refused request MUST answer exactly as `docs/api-contract.md` says: "unauthorized" status, a "Bearer" authentication challenge, and the message "Not authenticated", and MUST NOT read or change any stored food.
- **FR-004**: Every inventory request MUST act only for the account named by the sign-in proof; no request may use a fixed or default account.
- **FR-005**: Listing the inventory MUST return only the signed-in account's food.
- **FR-006**: Adding food, singly or in a batch, MUST store it under the signed-in account.
- **FR-007**: Marking opened or deleting food that belongs to another account MUST be answered "Item not found", exactly as for food that does not exist, and MUST leave that food unchanged.
- **FR-008**: Registering and signing in MUST keep working without a sign-in proof.
- **FR-009**: The app MUST send the sign-in proof with every inventory and product request it makes while signed in, including deleting food and looking up a scanned barcode.
- **FR-010**: When any of those requests is refused as not authenticated, the app MUST stop holding the sign-in proof and show the login page with the notice "Please log in again."
- **FR-011**: After returning to login this way, signing in again MUST show the inventory and use only the new sign-in proof.
- **FR-012**: Failures other than "not authenticated" MUST keep their current on-screen messages and MUST NOT send the user to login.
- **FR-013**: The sign-in proof MUST stay in memory only; this task does not save it across reloads (US-1-T-12).
- **FR-014**: Dev preview mode MUST keep working without a server or sign-in proof.

### Key Entities *(include if feature involves data)*

- **Account (user)**: A registered person, identified by an id. Owns zero or more food items. Unchanged by this task.
- **Food item**: One item in a fridge. Already records which account owns it; this task makes that owner the signed-in account instead of a fixed one.
- **Sign-in proof (access token)**: Issued at login (US-1-T-10), names one account and expires 24 hours later. The app holds it and sends it; the server checks it on every inventory and product request.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With two accounts that each added food, 100% of items each account sees in its inventory are its own, and 0 belong to the other.
- **SC-002**: 100% of inventory and product requests made with no, invalid or expired sign-in are refused, and none of them creates, changes or deletes food.
- **SC-003**: An attempt by one account to change or delete another account's food is refused every time, and the food is unchanged.
- **SC-004**: When a user's sign-in stops working, they reach the login page with "Please log in again." on their next action, with no stuck error screen, and can be back on their inventory after one successful sign-in.
- **SC-005**: Registering and signing in succeed for a new user with no prior sign-in, as before.

## Assumptions

- The rules for the sign-in proof (how it is signed, its claims, its 24-hour life) are already set in `docs/api-contract.md` by US-1-T-10; this task checks them and does not change them. No contract change is needed.
- An account that no longer exists counts as "not authenticated"; the contract's list of refused cases (missing, malformed, bad signature, expired) is read as including it, since such a proof cannot name a real user.
- Product lookup needs sign-in, as the contract states, even though product data is shared and not per-user.
- Food saved before this change stays under account 1 (the old placeholder); no data migration and no database schema change.
- There is no account deletion, sharing, or admin access in this task; each account sees only its own fridge (shared fridges are US-10 to US-13).
- Staying signed in across reloads, logging out clearing a saved proof, and an expired saved proof on reload are US-1-T-12 (#74).
