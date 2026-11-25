# Feature Specification: Stay Logged In Until You Log Out (US-1-T-12)

**Feature Branch**: `task/US-1-T-12`

**Created**: 2026-11-24

**Status**: Draft

**Input**: User description: "on issue #74. The previous session on #73 mentioned that #74 (US-1-T-12, staying logged in) can reuse signOut() and UnauthorizedError, so an expired saved token on reload lands on login the same way." Issue #74: "Reloading the page keeps a logged-in user on their inventory; the existing Log out button clears the saved token so reload or Back shows the login screen; an expired saved token lands on login, not an error. Depends on US-1-T-10."

**Source**: GitHub issue #74 (task US-1-T-12), part of story #47 (US-1.1: User Register, Login, Logout). Depends on US-1-T-10 (#72, login, `specs/005-user-login/`) and builds on US-1-T-11 (#73, token checks and return to login on refusal, `specs/009-user-scoped-items/`).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A reload keeps me signed in (Priority: P1)

Sam signs in and is looking at the fridge. Sam reloads the page, or closes the tab and opens FridgeWatch again later. Instead of the login screen, Sam goes straight back to the inventory and sees their own food.

**Why this priority**: Today every reload signs the user out, which makes the app unusable on a phone where pages reload often. This is the core of the task.

**Independent Test**: Sign in, reload the page, and confirm the inventory (not the login page) is shown and loads the same account's food without typing the password again.

**Acceptance Scenarios**:

1. **Given** Sam is signed in, **When** the page is reloaded, **Then** the inventory is shown without the login page, and it lists Sam's food.
2. **Given** Sam is signed in, **When** the app is opened again in a new page load, **Then** its first inventory request carries the same sign-in proof Sam got at login.
3. **Given** Sam signed in, **When** the page reloads, **Then** while the food is loading the inventory shows its loading state, never an empty fridge or a flash of the login page.
4. **Given** nobody has signed in on this browser, **When** the app opens, **Then** the login page is shown, as today.

---

### User Story 2 - Log out really logs me out (Priority: P1)

Sam clicks "Log out" on a shared computer. After that, reloading the page or pressing the browser's Back button shows the login page, never Sam's fridge. The next person has to sign in with their own account.

**Why this priority**: Once the sign-in is remembered, Log out must forget it, or the next person on the same computer gets Sam's fridge. It is as important as Story 1.

**Independent Test**: Sign in, click Log out, then reload and press Back; confirm the login page shows each time and no inventory request is made.

**Acceptance Scenarios**:

1. **Given** Sam is signed in, **When** Sam clicks "Log out", **Then** the login page is shown and the browser no longer holds Sam's sign-in proof.
2. **Given** Sam logged out, **When** the page is reloaded, **Then** the login page is shown and no inventory request is sent.
3. **Given** Sam logged out, **When** Sam presses the browser's Back button, **Then** the login page (or the page before FridgeWatch) is shown, never Sam's inventory.
4. **Given** Sam logged out and Alex signs in, **When** the page is reloaded, **Then** Alex (not Sam) stays signed in.

---

### User Story 3 - An expired sign-in sends me to login, not an error (Priority: P2)

Sam signed in more than a day ago. When Sam opens FridgeWatch, the remembered sign-in has expired. Instead of an error, Sam lands on the login page with "Please log in again." and, after signing in, is back on the inventory.

**Why this priority**: Without this, a remembered but expired sign-in would leave users stuck on an error screen every time they return. It reuses the return-to-login behavior from US-1-T-11.

**Independent Test**: Save a sign-in proof the server refuses, open the app, and confirm the login page shows "Please log in again.", the saved proof is gone, and signing in again works.

**Acceptance Scenarios**:

1. **Given** a remembered sign-in that the server refuses (expired or invalid), **When** the app opens, **Then** the login page shows "Please log in again." and no error screen is shown.
2. **Given** that refusal, **When** the page is reloaded again, **Then** the login page is shown (the refused proof was forgotten), without the notice.
3. **Given** the app returned to login this way, **When** Sam signs in again, **Then** the inventory is shown and the new sign-in is remembered.

---

### Edge Cases

- A refused request at any later time (not just on opening) forgets the remembered sign-in too, exactly like Log out, so a reload afterwards shows the login page.
- The browser blocks or has no saved storage (for example some private-browsing modes): sign-in still works for the open page, as it does today, and the app never crashes; it just does not survive a reload.
- The remembered value is damaged or empty: it is treated as no sign-in, and the login page is shown.
- The server cannot be reached when the app opens with a remembered sign-in: the inventory shows its normal "could not load" error with Retry, and the sign-in is kept, because it was not refused.
- Two tabs are open and Sam logs out in one: the other tab keeps working until its next reload or refused request. Logging out does not cancel the proof on the server; it only makes this browser forget it (the server has no sign-out yet).
- Dev preview mode (no server configured) keeps working as today and remembers nothing.
- Signing in remembers only the newest sign-in; there is never more than one remembered at a time.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: After a successful sign-in, the app MUST remember the sign-in proof in the browser so that it survives page reloads, closing the tab and restarting the browser, and is shared by every tab of that browser, until Log out or a refused request (decided 2026-11-24).
- **FR-002**: When the app opens and a remembered sign-in exists, it MUST show the inventory (in its loading state) instead of the login page, and use the remembered proof for every request.
- **FR-003**: When the app opens with no remembered sign-in, it MUST show the login page.
- **FR-004**: "Log out" MUST make the browser forget the remembered sign-in, so a reload or Back afterwards shows the login page and sends no inventory request.
- **FR-005**: When any request is refused as not authenticated, the app MUST forget the remembered sign-in and show the login page with "Please log in again." (the US-1-T-11 behavior, now also clearing what is remembered).
- **FR-006**: A new sign-in MUST replace any previously remembered one.
- **FR-007**: The app MUST NOT read or check the contents of the sign-in proof itself; whether it is still valid is decided only by the server's answer (`docs/api-contract.md`: the frontend treats the token as opaque).
- **FR-008**: If the browser cannot store or read the remembered sign-in, the app MUST behave as it does today (signed in until reload) and MUST NOT show an error for it.
- **FR-009**: A failure that is not a refusal (server unreachable, server error) MUST NOT forget the remembered sign-in.
- **FR-010**: Dev preview mode MUST keep working without remembering anything.

### Key Entities *(include if feature involves data)*

- **Remembered sign-in**: The sign-in proof (access token) from US-1-T-10, kept in the browser between page loads. At most one at a time. Created by signing in; removed by Log out or by any refused request. The browser does not look inside it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A signed-in user who reloads the page reaches their inventory with zero extra sign-in steps.
- **SC-002**: After Log out, 100% of reloads and Back presses show the login page, and none of them shows or requests the previous user's food.
- **SC-003**: A user returning with an expired sign-in sees the login page with "Please log in again." on their first screen, never an error screen, and is back on their inventory after one sign-in.
- **SC-004**: A temporary server outage on opening the app does not sign the user out: once the server is back, Retry shows their inventory without signing in again.

## Assumptions

- The sign-in proof and its 24-hour life are unchanged from US-1-T-10; no contract change and no server change. There is no server-side sign-out, so Log out only affects this browser.
- This task replaces US-1-T-10's and US-1-T-11's "token kept in memory only" rule; that rule existed only until this task.
- Return-to-login on a refused request, its "Please log in again." notice, and cancelling a sign-in's requests on sign-out already exist from US-1-T-11 and are reused, not rebuilt.
- "Back after Log out" means the browser's Back button on the same tab; the app has no separate pages to go back to, so Back either leaves FridgeWatch or reloads it, and either way the forgotten sign-in means the login page.
- Because the sign-in lasts until Log out (up to the 24-hour expiry), someone using a shared computer must click Log out; this was chosen over forgetting it when the tab closes.
- Remembering the email on the login page, "remember me" checkboxes, and refreshing a sign-in before it expires are out of scope.
