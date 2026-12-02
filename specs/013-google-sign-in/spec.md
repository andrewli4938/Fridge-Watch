# Feature Specification: Sign in with Google (US-1-T-15)

**Feature Branch**: `task/US-1-T-15`

**Created**: 2026-11-28

**Status**: Draft

**Input**: GitHub task #114 (US-1-T-15), under story #112 (US-1: Register, log in, and log out): "A Google button on the sign-in and create-account pages (hidden behind a flag until the backend merges) and POST /auth/google, which verifies the Google ID token, finds or creates the user by email with the Google profile name, and returns the same token as email sign-in. First to cut at the Sat Nov 28 freeze."

**Source**: Sprint 4 plan, Andrew's work item "Google sign-in, button and POST /auth/google backend (Medium, cut first)". Decisions made on 2026-11-28: Google's own verification is used. The account-store and agreement changes ship inside this task's PR. An email that already has an account signs into that account. If the team cuts the feature at the freeze, the PR is not approved.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create an account with Google (Priority: P1)

A new user on the sign-in or create-account screen chooses "Continue with Google", picks their Google account, and lands straight on their (empty) inventory. Their account is created with the email and name from their Google profile, so the inventory can greet them by name without them typing anything.

**Why this priority**: This is story #112 scenario 4 and the main reason for the feature: getting a new user in with no form to fill.

**Independent Test**: With a Google account that has never used FridgeWatch, choose "Continue with Google". Check that the inventory opens and that the new account's email and name match the Google profile.

**Acceptance Scenarios**:

1. **Given** a Google account with no FridgeWatch account, **When** I continue with Google from the sign-in screen, **Then** an account is created with my Google email and Google profile name and I see my inventory.
2. **Given** the create-account screen, **When** I continue with Google, **Then** the same thing happens. No separate "Sign in" step follows, unlike creating an account with email.
3. **Given** I signed up with Google, **When** I later reload the app, **Then** I stay signed in exactly as with email sign-in.

---

### User Story 2 - Sign back in with Google (Priority: P2)

A returning user can use Google again to reach the same account and the same food. This includes someone who first registered with email and a password and whose Google account uses the same email.

**Why this priority**: Without this, Google sign-in would only work once.

**Independent Test**: Sign in with Google twice and confirm both reach the same account and food. Then register with email and password, continue with Google using that same email, and confirm the same food appears.

**Acceptance Scenarios**:

1. **Given** I created my account with Google, **When** I continue with Google again, **Then** I reach the same account and my saved food.
2. **Given** I registered with email and password, and my Google account has the same email, **When** I continue with Google, **Then** I reach that existing account. Its stored name is kept, and a Google profile name fills it in only when no name was stored.
3. **Given** my account was created with Google and has no password, **When** I try to sign in with that email and any password, **Then** I see "Incorrect email or password.", the same message as any other failed sign-in.

---

### User Story 3 - Google sign-in stays out of the way until it is ready (Priority: P3)

The Google button appears only when the team has turned it on for the environment. Until then, and wherever it can't work, the sign-in and create-account screens look and behave exactly as they do today.

**Why this priority**: The feature can be cut at the freeze, and the button must never show up broken in the release.

**Independent Test**: With Google sign-in turned off, confirm neither account screen shows a Google button. Then turn it on and confirm both screens do.

**Acceptance Scenarios**:

1. **Given** Google sign-in is turned off for this environment, **When** I open sign-in or create account, **Then** no Google button is shown and email sign-in works as before.
2. **Given** Google sign-in is turned on, **When** I open either screen, **Then** a "Continue with Google" button is shown below the email form, separated by an "or" divider.

---

### Edge Cases

- I close the Google window or cancel: I stay on the same screen with no error and can try again.
- Google says the account's email is not verified: no account is created or signed into, and I see "Could not sign in with Google. Please try again."
- The proof of sign-in from Google is missing, forged, expired, or was issued for a different app: the server refuses it with the same message, and nothing is created.
- The server is unreachable: I see "Could not sign in with Google. Please try again." and stay on the screen.
- The Google sign-in service can't load, for example when it is blocked: the Google button doesn't appear, and email sign-in still works.
- My Google email differs only in capitals from an email account: it is treated as the same account, as email sign-in already does.
- My Google profile has no name: the account is created with no name, and the greeting uses its no-name form.
- Signing in with Google replaces any earlier saved sign-in, the same as email sign-in.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: When Google sign-in is turned on for the environment, the sign-in and create-account screens MUST each show a "Continue with Google" action. When it is off, neither screen shows it.
- **FR-002**: Completing Google sign-in MUST sign the user in and open their inventory directly, from either screen.
- **FR-003**: The server MUST accept a Google sign-in only after confirming that it came from Google, was issued for FridgeWatch, has not expired, and carries a verified email. Otherwise it MUST refuse it with a not-authenticated result and change nothing.
- **FR-004**: When no account has that email (compared case-insensitively), the server MUST create one with the email and the Google profile name (or no name), and with no password.
- **FR-005**: When an account already has that email, the server MUST sign into it. It MUST keep a stored name and fill in the Google name only when none was stored.
- **FR-006**: Google sign-in MUST give the same kind of signed-in session as email sign-in, so saving it, reloading, logging out and expiry all behave the same.
- **FR-007**: An account without a password MUST NOT be reachable through email and password sign-in. The attempt shows the existing "Incorrect email or password." message.
- **FR-008**: Cancelling Google sign-in MUST leave the user on the same screen with no error. Any other failure MUST show "Could not sign in with Google. Please try again."
- **FR-009**: Existing accounts and email registration, sign-in and logout MUST keep working unchanged.
- **FR-010**: The team's shared API agreement MUST describe exactly what the Google sign-in request sends and every response it can return, before the code that relies on it merges.

### Key Entities *(include if feature involves data)*

- **Account**: an existing user account. It gains the ability to exist **without a password**, when it was created through Google. It is still identified by its normalized email, and its optional name comes from the person or from Google.
- **Google sign-in proof**: a short-lived statement from Google that a person controls a Google account with a given email and name. It is checked once per sign-in and never stored.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A new user reaches their inventory from the sign-in screen with Google in 3 taps or fewer and without typing anything.
- **SC-002**: A returning Google user reaches the same account and food every time, in 100% of attempts with the same Google account.
- **SC-003**: 0 accounts are created or signed into from a refused, expired, unverified, or wrong-app Google proof.
- **SC-004**: With Google sign-in turned off, the account screens are visually and behaviourally identical to before this feature. Every existing sign-in and registration check still passes.
- **SC-005**: Existing email accounts keep signing in with their password after the change, with no data lost.

## Assumptions

- Google sign-in is the Sprint 4 plan's first cut at the Sat Nov 28 freeze. It ships as its own PR, and if it is cut, that PR is simply not approved.
- The team approves the new verification dependency in this PR's review (team rule on new dependencies).
- Making the password optional on accounts, and completing the shared API agreement for Google sign-in, ship inside this task's PR rather than a separate one first. The user chose this on 2026-11-28, knowingly departing from `docs/workflow.md`. The agreement change is still announced in the group chat before it is committed (constitution V).
- Setting up Google itself (consent screen, app ID for the final domain, deployment settings) is done by the service owners (Rin and Jen). Until then the feature stays turned off, and automated tests use a stand-in for Google.
- The Google button sits on the sign-in and create-account screens from US-1-T-14 (PR #115). Whichever merges second resolves the small overlap.
- The "Welcome back, [name]" greeting is Donovan's work and is out of scope here.
- Linking or unlinking Google from settings, and other providers (Apple and so on), are out of scope.
