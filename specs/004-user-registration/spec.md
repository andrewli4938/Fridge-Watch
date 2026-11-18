# Feature Specification: User Registration (US-1-T-9)

**Feature Branch**: `004-user-registration`

**Created**: 2026-11-18

**Status**: Draft

**Input**: User description: "A new user registers with an email and an 8+ character password from a register page linked from login; a duplicate email (any case), malformed email or short password shows a clear error, and only a password hash is stored. This comes from existing github issue #71"

**Source**: GitHub issue #71 (task US-1-T-9), part of story #47 (US-1.1: User Register, Login, Logout). Depends on #70 (auth rules in the API contract, merged).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create an account (Priority: P1)

A person who has never used FridgeWatch opens the app, sees the login screen, follows a "Create an account" link to a register page, enters their email and a password of at least 8 characters, and submits. Their account is created and they can move on to signing in.

**Why this priority**: Without an account nobody can reach their fridge inventory. Every other auth task (log in, per-user data, staying logged in) needs accounts to exist.

**Independent Test**: From the login screen, follow the link to the register page, submit `sam@example.com` with a 10-character password, and confirm the account now exists (registering the same email again is refused) and that the stored record holds no copy of the password.

**Acceptance Scenarios**:

1. **Given** the login screen, **When** the user selects the "Create an account" link, **Then** the register page opens with an email field, a password field and a submit button.
2. **Given** the register page and an email with no account, **When** the user submits that email and a password of 8 or more characters, **Then** the account is created, the user is taken back to the login screen, a message says the account was created and they can sign in, and the email field is already filled with their (normalized) email.
3. **Given** the register page, **When** the user wants to go back, **Then** a link returns them to the login screen.

---

### User Story 2 - Clear errors for bad input (Priority: P1)

A person who mistypes their email, picks a password that is too short, or uses an email that already has an account sees a plain message saying what went wrong, stays on the register page with their email still filled in, and can fix it and try again.

**Why this priority**: A silent or vague failure leaves the user unable to create an account at all, which blocks the same value as Story 1.

**Independent Test**: Submit each bad input on the register page and check the exact message shown and that no account was created.

**Acceptance Scenarios**:

1. **Given** an account exists for `sam@example.com`, **When** the user registers with `Sam@Example.com` (any mix of case, with or without surrounding spaces), **Then** the page shows "An account with this email already exists." and no second account is created.
2. **Given** the register page, **When** the user submits an email not in `name@domain.tld` form (for example `sam`, `sam@`, `sam@example`), **Then** the page shows "Enter a valid email address." and no account is created.
3. **Given** the register page, **When** the user submits a password shorter than 8 characters, **Then** the page shows "Password must be at least 8 characters." and no account is created.
4. **Given** any of the errors above, **When** the message is shown, **Then** the email the user typed is still in the field and the password field can be corrected and resubmitted.
5. **Given** the service cannot be reached or fails unexpectedly, **When** the user submits, **Then** a readable "could not create your account, please try again" style message is shown instead of a blank screen.

---

### User Story 3 - Passwords are never stored in readable form (Priority: P1)

The person trusts FridgeWatch with a password they may reuse elsewhere. Only a one-way hash of the password is kept, so anyone who reads the stored account data cannot recover the password.

**Why this priority**: A security requirement written into the issue and the contract; a leak of plain passwords cannot be undone.

**Independent Test**: Register an account, then inspect the stored account record: it holds the email and a hash that is not equal to, and does not contain, the password; the account response sent back to the app holds only the id and email.

**Acceptance Scenarios**:

1. **Given** a successful registration, **When** the stored account record is inspected, **Then** it contains the normalized email and a password hash, and the plain password appears nowhere in it.
2. **Given** two accounts registered with the same password, **When** their stored hashes are compared, **Then** the hashes differ.
3. **Given** a successful registration, **When** the app receives the result, **Then** it contains the account id and email only, never the password or its hash.

---

### Edge Cases

- Email with leading/trailing spaces or capital letters (`  Sam@Example.COM `) is trimmed and lowercased, then checked and stored as `sam@example.com`.
- Password of exactly 8 characters is accepted; exactly 7 is refused.
- Password made of spaces or with leading/trailing spaces is taken as typed (not trimmed) and only its length is checked.
- Both email and password invalid at once: the email error is reported (one message at a time, email first).
- Two registrations for the same email arriving at nearly the same time: exactly one account is created; the other gets the duplicate-email message.
- Double-clicking submit: the button is disabled while a request is in flight, so only one request is sent.
- Empty email or empty password: treated like any other bad input, so an empty email shows "Enter a valid email address." and an empty password shows "Password must be at least 8 characters."

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The login screen MUST show a link to the register page, and the register page MUST show a link back to the login screen.
- **FR-002**: The register page MUST collect an email and a password and submit them together.
- **FR-003**: The system MUST trim surrounding spaces from the email and lowercase it before checking or storing it, so emails differing only in case or surrounding spaces name the same account.
- **FR-004**: The system MUST refuse an email that is not in `name@domain.tld` form with the message "Enter a valid email address."
- **FR-005**: The system MUST refuse a password shorter than 8 characters with the message "Password must be at least 8 characters."
- **FR-006**: The system MUST refuse an email that already has an account, in any letter case, with the message "An account with this email already exists.", and MUST NOT create a second account for it, including when two requests arrive at once.
- **FR-007**: The system MUST store only a salted one-way hash of the password, never the password itself or a reversible form of it.
- **FR-008**: On success the system MUST create exactly one account and return its id and normalized email, and nothing else about the account.
- **FR-009**: The register page MUST show the system's error message to the user in readable text, keep the typed email, and let the user resubmit.
- **FR-010**: The register page MUST show a readable fallback message when the request fails for any reason other than the three validation errors above.
- **FR-011**: Registering MUST NOT by itself grant access to any inventory; access comes only from signing in.
- **FR-012**: The register page MUST prevent a second submission while one is in progress.
- **FR-013**: After a successful registration the user MUST be returned to the login screen with a message that the account was created and the email field filled with the normalized email; the password field MUST be empty.

### Key Entities

- **User account**: One person who can sign in. Holds an id, a normalized email (unique, case-insensitive), and a password hash. Owns the food items in their fridge (ownership is handled by a later task).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new user can get from the login screen to a created account in under 1 minute.
- **SC-002**: 100% of the three bad-input cases (duplicate email in any case, malformed email, short password) show their specific message and create no account.
- **SC-003**: In 0 stored accounts can the plain password be found or recovered from the stored data.
- **SC-004**: Each acceptance scenario above is covered by at least one automated test whose name starts with `US-1-T-9`.

## Assumptions

- Registration rules, messages and the account shape follow `docs/api-contract.md` (Auth section, merged in #70); this spec does not change them.
- No email verification, password strength rules beyond length, maximum password length, password reset, or terms acceptance in this task.
- Signing in with the new account is task US-1-T-10 (#72); per-user inventory is US-1-T-11 (#73); staying logged in is US-1-T-12 (#74).
- The user is not signed in automatically after registering (clarified 2026-11-18, option A), so this task does not depend on US-1-T-10; auto sign-in can be added later by that task if the team wants it.
- When both email and password are invalid, only the email error is shown; the contract does not set an order.
- A single password field is used (no "confirm password" field), matching the issue's wording.
- The existing login screen is reused as the entry point; only a link to the register page is added to it.
