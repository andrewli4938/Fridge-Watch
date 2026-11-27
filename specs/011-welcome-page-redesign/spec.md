# Feature Specification: Welcome Page and Redesign (US-16)

**Feature Branch**: `task/US-16-T-1`

**Created**: 2026-11-25

**Status**: Draft

**Input**: Sprint 4 story 4.7: "As a new user, I want a welcome page and a clear, consistent design so that I understand FridgeWatch and find it easy to use."

**Source**: GitHub story #103. Donovan owns the welcome page; Israel owns the shared theme, final logo, and food-type icons. Session lifetime and the destination after an unauthorized response are owned by Rin.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Understand the app before signing in (Priority: P1)

A signed-out user opening FridgeWatch sees a phone-friendly introduction that explains the app and offers clear paths to sign in or create an account. A brief refrigerator-opening transition connects the product idea to the welcome content without delaying the user.

**Why this priority**: This is the first experience for a new user and explains the product before asking for account details.

**Independent Test**: Open FridgeWatch with no active sign-in, confirm the introduction and description appear, then follow each account action to its existing screen.

**Acceptance Scenarios**:

1. **Given** no user is signed in, **When** FridgeWatch opens, **Then** the welcome page identifies FridgeWatch, briefly explains expiration tracking, and offers "Sign in" and "Create account".
2. **Given** the welcome page is shown, **When** the user chooses "Sign in", **Then** the existing sign-in screen is shown.
3. **Given** the welcome page is shown, **When** the user chooses "Create account", **Then** the existing create-account screen is shown.
4. **Given** a valid sign-in is already active, **When** FridgeWatch opens, **Then** the user goes directly to their inventory without seeing the welcome transition.

---

### User Story 2 - Move through a polished phone experience (Priority: P2)

A phone user sees consistent colors, type, spacing, rounded shapes, and controls across the welcome, account, scanning, review, and inventory screens.

**Why this priority**: The Sprint 4 goal specifically responds to feedback that the current interface looks basic and is difficult to scan as one product.

**Independent Test**: Complete the release flow on a phone-sized screen and confirm every screen uses the shared visual language without clipped content or undersized primary controls.

**Acceptance Scenarios**:

1. **Given** a phone-sized screen, **When** the user moves from welcome through sign-in to inventory, **Then** content remains readable without horizontal scrolling and primary controls remain easy to tap.
2. **Given** any redesigned screen, **When** it is compared with the others, **Then** it uses the same approved theme for color, typography, corner shape, and control hierarchy.

---

### User Story 3 - Recognize locations and food types quickly (Priority: P3)

A user can recognize Fridge, Freezer, and supported food types from consistent icons. Custom categories use the icon of their Fridge or Freezer parent.

**Why this priority**: Icons improve scanning, but the app remains usable with text and placeholders if final artwork is cut at feature freeze.

**Independent Test**: View items from each built-in location and food type and confirm the matching icon appears with its text label; view a custom category and confirm it uses its parent icon.

**Acceptance Scenarios**:

1. **Given** an item has a built-in location or food type, **When** the item is shown, **Then** the matching approved icon appears without replacing its text label.
2. **Given** an item belongs to a custom category, **When** it is shown, **Then** its icon matches that category's Fridge or Freezer parent.

---

### Edge Cases

- A user who prefers reduced motion sees the final welcome content immediately without the refrigerator-opening or zoom transition.
- A user can skip the welcome transition and use the account actions immediately.
- The welcome experience fits a narrow phone in portrait orientation and respects the device's safe areas.
- If final artwork is not ready, named placeholders remain usable and can be replaced without changing page behavior.
- A missing or decorative icon never removes the text needed to understand an action, location, or food type.
- Authentication failures and session expiration never expose another user's inventory; their final welcome or sign-in routing is defined by the Sprint 4 session task.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: A signed-out opening MUST show a welcome page before the account forms.
- **FR-002**: The welcome page MUST identify FridgeWatch and explain that it tracks refrigerator food and expiration attention.
- **FR-003**: The welcome page MUST provide distinct actions that reach the existing sign-in and create-account screens.
- **FR-004**: A valid active sign-in MUST bypass the welcome page and continue directly to inventory.
- **FR-005**: The welcome entrance MUST depict a refrigerator opening and transition to the welcome content in no more than two seconds.
- **FR-006**: The welcome entrance MUST provide a skip control and MUST present a non-animated final state when the user prefers reduced motion.
- **FR-007**: Welcome content and account actions MUST remain understandable to assistive technology; decorative animation MUST not be announced as content.
- **FR-008**: Redesigned screens MUST support a phone portrait layout without horizontal scrolling and MUST use touch-friendly primary controls.
- **FR-009**: The app MUST use one approved theme for colors, typography, corner shape, and control hierarchy across its screens.
- **FR-010**: The app MUST provide replaceable logo, location, and food-type artwork at the fixed names in the Sprint 4 plan.
- **FR-011**: Icons MUST supplement meaningful text rather than serve as the only name for an item, category, or action.
- **FR-012**: Custom categories MUST display the artwork of their Fridge or Freezer parent.

### Key Entities *(include if feature involves data)*

This story introduces no stored entity and changes no API data. It presents existing account, inventory, location, category, and food-type information.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new user can state what FridgeWatch does and reach either account screen from the first page with one action.
- **SC-002**: The welcome transition finishes within two seconds, and both Skip and reduced-motion paths expose the final content immediately.
- **SC-003**: The welcome page has no horizontal overflow at a 390 by 844 phone viewport, and its primary controls are at least 44 pixels high.
- **SC-004**: A returning user with a valid active sign-in reaches inventory with zero welcome or sign-in actions.
- **SC-005**: Every supported built-in location and food type has a visible text label even if its final icon is unavailable.

## Assumptions

- Existing registration, sign-in, inventory, scanning, review, and sign-out behavior is reused rather than rebuilt by this story.
- The shared theme and final artwork can land independently after the welcome page because fixed placeholders preserve the integration points.
- Token storage and unauthorized-response routing are specified and tested by Rin's Sprint 4 session work, not by the welcome-page task.
- Google sign-in is a separate US-1 task and can be cut without changing this welcome story's email account paths.
- No backend endpoint, database migration, or API-contract change is needed for the welcome page or shared visual design.
