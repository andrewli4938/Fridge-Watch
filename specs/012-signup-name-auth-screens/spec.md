# Feature Specification: Name at Sign-up and Account Screen Tidy-up (US-1-T-14)

**Feature Branch**: `task/US-1-T-14`

**Created**: 2026-11-28

**Status**: Draft

**Input**: GitHub task #113 (US-1-T-14), under story #112 (US-1: Register, log in, and log out): "Create account gets an optional Name field sent to POST /auth/register (backend from US-1-T-13, #100); sign-in and create-account pages are edited to match the redesign; the Log out button moves to its agreed spot."

**Source**: Sprint 4 plan, Andrew's work item: "Name field on create account, sign-in and sign-out page edits, and logout button placement." Storing the name is already done by US-1-T-13. Showing "Welcome back, [name]" on inventory belongs to Donovan, Google sign-in to US-1-T-15 (#114), and where a refused session lands to Rin's session task.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Give my name when I create an account (Priority: P1)

A new user creating an account can type their name along with their email and password. The name is optional: leaving it empty still creates the account. The name they give is saved with the account, so later screens can greet them by name.

**Why this priority**: The Sprint 4 "done when" requires that a new user can create an account with a name. The greeting on inventory depends on this.

**Independent Test**: Create one account with a name and one without. Confirm both succeed, the first account's stored name is the trimmed text typed, and the second has no name.

**Acceptance Scenarios**:

1. **Given** the create-account screen, **When** it is shown, **Then** a Name field appears with Email and Password and is clearly marked optional.
2. **Given** I enter the name "Sam", a valid email and a valid password, **When** I create the account, **Then** the account is created with the name "Sam" and I continue to sign in as before.
3. **Given** I leave Name empty or type only spaces, **When** I create the account, **Then** the account is created with no name and no error is shown.
4. **Given** account creation fails (for example the email is already used), **When** the error appears, **Then** the name, email and password I typed are kept so I can correct and retry.

---

### User Story 2 - Sign-in and create-account screens look like the rest of FridgeWatch (Priority: P2)

A user arriving from the redesigned welcome page sees sign-in and create-account screens in the same visual style, with phone-friendly controls and a clear way to move between the account screens.

**Why this priority**: The Sprint 4 goal responds to feedback that the UI looks basic. These are the first screens after the welcome page.

**Independent Test**: On a 390 × 844 phone viewport, open each account screen from the welcome page. Confirm the agreed redesign elements are present, nothing scrolls sideways, and every primary control is easy to tap.

**Acceptance Scenarios**:

1. **Given** a phone-sized screen, **When** either account screen is shown, **Then** it fits without horizontal scrolling and its inputs and buttons are at least 44 pixels tall.
2. **Given** either account screen, **When** it is shown, **Then** it shows the same FridgeWatch logo and name as the welcome page above its heading.
3. **Given** either account screen, **When** I choose "Back", **Then** the welcome page is shown.
4. **Given** I am on a phone, **When** I tap any field on either account screen, **Then** the page does not zoom in. The email field brings up the email keyboard, and the browser can offer saved or suggested credentials.
5. **Given** the sign-in screen, **When** I choose to create an account, **Then** the create-account screen is shown, and the reverse also works, as today.

---

### User Story 3 - Find Log out where the team agreed (Priority: P3)

A signed-in user can find Log out in its agreed place, and using it signs them out so the inventory needs a new sign-in.

**Why this priority**: Logging out already works. This story only changes where it sits and where it lands.

**Independent Test**: Sign in, find Log out in its agreed place, use it, and confirm the inventory is no longer reachable without signing in again.

**Acceptance Scenarios**:

1. **Given** I am signed in on any signed-in screen, **When** I look at the top bar, **Then** I see an "Account" control in place of the old Log out button, and "Scan food" is still shown on inventory.
2. **Given** I open the Account control, **When** the menu appears, **Then** it contains "Log out". Tapping outside the menu or pressing Escape closes it without logging out.
3. **Given** I am signed in, **When** I choose Log out from the menu, **Then** I am signed out, the welcome page is shown (story #112 scenario 3), and a reload does not sign me back in.

---

### Edge Cases

- A name with surrounding spaces is saved trimmed. A name of only spaces counts as no name.
- A very long name is sent as typed. The screen keeps its layout and does not scroll sideways while the name is typed.
- Submitting twice quickly creates the account only once, as today.
- A failed account creation keeps every typed field and shows the server's error message, as today.
- An older account with no name still signs in and logs out normally.
- Logging out while a request is still loading never shows the previous user's food to the next user, as today.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The create-account screen MUST offer an optional Name field, labeled so users know it is optional.
- **FR-002**: Creating an account MUST send the typed name along with the email and password. An empty or spaces-only name MUST count as no name.
- **FR-003**: Account creation MUST succeed with or without a name. All existing validation messages (invalid email, short password, email already used) MUST behave as today.
- **FR-004**: After a failed account creation, the Name, Email and Password fields MUST keep what the user typed.
- **FR-005**: After a successful account creation, the user MUST continue to sign-in as today, with the email filled in and the "Account created" notice.
- **FR-006**: The sign-in and create-account screens MUST fit a 390 × 844 portrait screen without horizontal scrolling. Their inputs and buttons MUST be at least 44 pixels tall.
- **FR-007**: The sign-in and create-account screens MUST show the welcome page's FridgeWatch logo and name, and MUST each offer a "Back" action that returns to the welcome page.
- **FR-007a**: Text inputs on both account screens MUST NOT cause the phone browser to zoom when tapped. Each field MUST identify its purpose (name, email, new or current password) so the phone shows the right keyboard and can fill in credentials.
- **FR-008**: On every signed-in screen, the top bar MUST show an "Account" control in place of the standalone Log out button. Opening it MUST show a menu containing "Log out". The menu MUST close on Escape or on a tap outside it, without logging out.
- **FR-009**: Log out MUST sign the user out exactly as today: it forgets the saved sign-in, cancels pending requests and clears the previous user's food. It MUST then show the welcome page instead of the sign-in page.
- **FR-010**: All controls added or moved by this feature MUST be keyboard-operable and named for assistive technology.

### Key Entities *(include if feature involves data)*

- **Account**: an existing user account. It gains no new stored fields here. Its optional display name already exists (US-1-T-13), and this feature only lets the user supply it at creation.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new user can create an account with a name in one pass through the create-account screen, with no extra steps compared to today.
- **SC-002**: Creating an account without a name succeeds on the first attempt with no error shown.
- **SC-003**: At a 390 × 844 viewport, both account screens have zero horizontal overflow, and every input and button is at least 44 pixels tall.
- **SC-004**: A signed-in user can log out in two taps (Account, then Log out) from any signed-in screen, in under 5 seconds.
- **SC-005**: After Log out, the welcome page is shown, and reloading the app never returns to that user's inventory.
- **SC-006**: On a phone, tapping any field on either account screen causes no page zoom.

## Assumptions

- The backend already accepts and trims an optional name at account creation (US-1-T-13, merged). The API contract needs no change.
- Registering still does not sign the user in; they sign in next, as today.
- Showing "Welcome back, [name]" on inventory is Donovan's work and out of scope.
- Google sign-in (US-1-T-15) and its button are out of scope.
- Where a refused or expired session lands is Rin's session task and out of scope. Only the user-chosen Log out moves to the welcome page here, so this task must coordinate with Rin, who edits the same sign-out flow.
- The Account menu holds only Log out. Showing the signed-in name or email in it would need the current-user lookup that the "Welcome back, [name]" work also uses, so it is left out to avoid overlap.
- The redesign elements (logo and name, Back to welcome, no zoom on input, right keyboards) are a mobile-first default chosen on 2026-11-28 because the team had not fixed a list. Change them here if the team agrees otherwise.
- The shared theme (US-16-T-5) already supplies colors, fonts and corner radius, so this feature does not change the theme.
- The generated UI component library is reused unchanged, and no new dependency is added.
- No name length limit is enforced by the screen beyond what the server accepts.
