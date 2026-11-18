# Feature Specification: User Login (US-1-T-10)

**Feature Branch**: `task/US-1-T-10`

**Created**: 2026-11-18

**Status**: Draft

**Input**: User description: "The login page stops accepting any credentials: the right email and password show the inventory and give the app a token, while a wrong password or unknown email both show "Incorrect email or password." Depends on US-1-T-9."

**Source**: GitHub issue #72 (task US-1-T-10), part of story #47 (US-1.1: User Register, Login, Logout). Depends on US-1-T-9 (#71, registration, `specs/004-user-registration/`).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sign in with my account (Priority: P1)

A person who has registered opens FridgeWatch, enters the email and password they registered with on the login screen, and submits. They see their fridge inventory, and the app now holds proof that they signed in, which it sends along when it loads or adds food.

**Why this priority**: Today the login screen lets anyone in with anything. Real sign-in is the gate every other auth task builds on (per-user inventory, staying logged in).

**Independent Test**: Register `sam@example.com`, sign out if needed, then sign in with the same email and password and confirm the inventory appears and that the next inventory request carries the sign-in proof.

**Acceptance Scenarios**:

1. **Given** an account for `sam@example.com`, **When** the user signs in with that email and its password, **Then** the inventory screen is shown.
2. **Given** an account for `sam@example.com`, **When** the user signs in with `  Sam@Example.COM ` and the right password, **Then** they are signed in, because the email is trimmed and lowercased before it is looked up.
3. **Given** a successful sign-in, **When** the system answers, **Then** it returns a sign-in proof (an access token) that identifies the account and expires after a fixed time.
4. **Given** a successful sign-in, **When** the app loads the inventory or adds a food item, **Then** it sends the access token with that request.

---

### User Story 2 - Wrong details are refused without revealing which part was wrong (Priority: P1)

A person who mistypes their password, or uses an email that has no account, stays on the login screen and sees "Incorrect email or password." The message is the same in both cases, so nobody can use the login screen to find out which emails have accounts.

**Why this priority**: Without this, the login screen still lets anyone in, which is the bug this task fixes.

**Independent Test**: Submit a registered email with a wrong password, then an unregistered email, and confirm both show exactly "Incorrect email or password.", the user stays on the login screen and no token is given.

**Acceptance Scenarios**:

1. **Given** an account for `sam@example.com`, **When** the user signs in with a wrong password, **Then** the login screen shows "Incorrect email or password." and the inventory is not shown.
2. **Given** no account for `nobody@example.com`, **When** the user signs in with that email, **Then** the login screen shows exactly the same "Incorrect email or password." message.
3. **Given** a refused sign-in, **When** the message is shown, **Then** the typed email is still in the field and the user can correct the password and try again.
4. **Given** the service cannot be reached or fails unexpectedly, **When** the user submits, **Then** a readable "could not sign in, please try again" style message is shown instead of a blank screen.

---

### Edge Cases

- Password is checked exactly as typed (not trimmed, case-sensitive): `Secret123` does not match a password registered as `secret123`.
- A malformed email (for example `sam`) is not given its own message on login; it simply matches no account and shows "Incorrect email or password."
- Double-clicking submit sends only one sign-in request (the button is disabled while one is in progress).
- The token is held only while the page is open; reloading the page returns to the login screen (staying signed in is US-1-T-12).
- Logging out with the existing button returns to the login screen and the app stops holding the token; signing in again gets a new token.
- Right after registering, the login screen still shows the "account created" notice and the filled-in email, and signing in from there works the same way.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST trim surrounding spaces from the email and lowercase it before looking up the account, the same way registration stores it.
- **FR-002**: The system MUST accept a sign-in only when the email belongs to an account and the password matches that account's stored password hash.
- **FR-003**: On success the system MUST return an access token and its type ("bearer"), following `docs/api-contract.md`.
- **FR-004**: The access token MUST identify the account, MUST expire after a fixed time, and MUST be signed with a secret kept in the server's configuration so it cannot be forged or altered.
- **FR-005**: For an unknown email or a wrong password the system MUST refuse the sign-in as unauthorized with the single message "Incorrect email or password.", identical in both cases.
- **FR-006**: The login screen MUST show the inventory only after a successful sign-in, and MUST show the system's refusal message otherwise.
- **FR-007**: The login screen MUST show a readable fallback message when the request fails for any reason other than a refused sign-in.
- **FR-008**: The app MUST keep the access token in memory while signed in and send it with its inventory requests (loading and adding food).
- **FR-009**: The login screen MUST prevent a second submission while one is in progress and MUST keep the typed email after a failed attempt.
- **FR-010**: The system MUST never return or log the password or its hash in a sign-in response.

### Key Entities

- **User account**: Created by registration (US-1-T-9). Holds an id, a normalized email and a password hash. Sign-in reads it and never changes it.
- **Access token**: Proof of a successful sign-in. Names the account's id, has an expiry time, and is signed by the server. Not stored by the server.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A registered user can get from the login screen to their inventory in under 30 seconds.
- **SC-002**: 100% of sign-ins with a wrong password or an unknown email are refused with the same message, and none reach the inventory.
- **SC-003**: A wrong password and an unknown email produce responses that cannot be told apart by status or message.
- **SC-004**: Each acceptance scenario above is covered by at least one automated test whose name starts with `US-1-T-10`.

## Assumptions

- The sign-in request and responses follow `docs/api-contract.md` (`POST /auth/login`); this spec does not change the contract.
- The token lasts 24 hours, as `docs/api-contract.md` sets. After it expires nothing happens in this task; how an expired token is handled is US-1-T-11 (requests refused) and US-1-T-12 (saved tokens).
- The server does not check tokens on inventory or product requests yet, and every user still sees the same inventory; checking tokens and per-user items are US-1-T-11 (#73).
- Keeping the user signed in across reloads, and clearing a saved token on logout, are US-1-T-12 (#74).
- No login rate limiting, account lockout, "remember me", or password reset in this task.
- The signing secret is already in the server's local environment configuration.
- The existing login screen and logout button are reused; only their behavior changes.
