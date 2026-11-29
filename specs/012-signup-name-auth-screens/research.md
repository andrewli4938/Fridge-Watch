# Research: Name at Sign-up and Account Screen Tidy-up (US-1-T-14)

No `NEEDS CLARIFICATION` remained in Technical Context. The decisions below settle the design choices the spec left to planning.

## R1. Who trims the name

- **Decision**: Send `name` exactly as typed, so `registerUser(email, password, name)` puts `{ email, password, name }` in the body. The server trims it and stores blank or spaces-only as `null`.
- **Rationale**: The contract already defines this, and US-1-T-13's tests cover it. It matches how `Register.tsx` already treats email ("Send what was typed; the server trims"). Keeping one place that normalizes avoids two rules drifting apart.
- **Alternatives considered**:
  - Trim in the browser and send `null` for blank. Harmless, but it duplicates the server rule and adds a branch to explain.
  - Leave `name` out when it's blank. That adds a conditional for the same result.

## R2. Account menu: Base UI `Menu` or hand-written

- **Decision**: Write `components/AccountMenu.tsx` with `Menu.Root`, `Menu.Trigger`, `Menu.Portal`, `Menu.Positioner`, `Menu.Popup` and `Menu.Item` from `@base-ui/react/menu`. The trigger renders the existing `Button`.
- **Rationale**: Base UI is already installed (`Button` is built on it), so this adds no dependency. It provides the `menu` and `menuitem` roles, `aria-haspopup` and `aria-expanded`, Escape and outside-tap to close, focus return to the trigger, and arrow-key focus. Writing those by hand would mean several effects and listeners that are harder to explain line by line.
- **Testing note**: The trigger opens on `mousedown`, and on `click` when no pointer event came before it, which covers keyboard and jsdom. Tests can open the menu with `fireEvent.click` (or `fireEvent.mouseDown`) on the "Account" button and then find `getByRole('menuitem', { name: 'Log out' })`. The popup is portaled to `document.body`, which Testing Library's `screen` still searches. Check this with one spike test before writing the rest.
- **Alternatives considered**:
  - A disclosure button that shows a panel. The Escape and outside-tap code would have to be written by hand.
  - A shadcn `DropdownMenu` generated into `components/ui/`. That needs the team's OK to edit generated files (AGENTS rule 7) and gains nothing over using Base UI directly.

## R3. Log out lands on welcome; 401 does not change

- **Decision**: In `App.tsx` `signOut(loginNotice)`, show the welcome view when `loginNotice === null` (user-chosen Log out) and the login view otherwise (a refused token, which shows "Please log in again.").
- **Rationale**: This meets story #112 scenario 3 with a one-line change. It keeps the 401 path exactly as today, because that path belongs to Rin's session task. The existing `loginNotice === null` branch already separates the two cases for the saved token.
- **Coordination**: Rin's task changes the same function so that 401 also goes to welcome. Whoever merges second resolves a one-line conflict. Tell Rin before opening the PR.
- **Alternatives considered**: Sending both cases to welcome. Rejected because that is Rin's scope and would duplicate their tests.

## R4. Mobile behavior of the account screens

- **Decision**:
  - Inputs use `text-base` (16px) and `h-12` (48px), and buttons use `h-12`, matching the welcome page's actions.
  - Name: `autoComplete="name"`, `autoCapitalize="words"`, `enterKeyHint="next"`.
  - Email: `type="email"`, `autoComplete="email"`, `autoCapitalize="none"`, `spellCheck={false}`.
  - Password: `current-password` on sign-in and `new-password` on create-account, as today.
- **Rationale**: iOS Safari zooms into any focused input whose font size is under 16px, and today's inputs are `text-sm` (14px). Turning off zoom with `maximum-scale` in the viewport meta would block pinch-zoom, which hurts accessibility, so this fixes the font size instead. The autocomplete and capitalization hints give phones the right keyboard and let password managers fill in.
- **Alternatives considered**: Adding `maximum-scale=1` to the viewport meta. Rejected because it blocks user zoom.

## R5. Existing tests that change

These tests are mostly the author's own earlier US-1 tasks. They change because the spec changes the behavior, and none of their assertions are removed or weakened:

| Test | Today | After |
|---|---|---|
| Many in `App.test.tsx` that use `button /log out/i` as the "signed in" marker | Log out is a visible button | Use the "Account" button as the marker |
| US-1-T-9 AC7, US-1-T-10 AC10, US-1-T-12 AC4, US-1-T-11 AC10 that click Log out | Click the button | A shared `logOut()` helper opens Account, then chooses the "Log out" menu item. US-1-T-11 AC10 opens it while the add-food dialog is open, using `hidden: true` as today. |
| US-1-T-9 AC7 | After logout, checks the login form's email field is empty | After logout the welcome page shows, so it chooses "Sign in" first, then makes the same assertions |
| US-1-T-10 AC10 and US-1-T-12 AC4 | Expect a "Sign in" button after logout or reload | Still pass, because the welcome page has "Sign in" |
| The US-1-T-9 App test that checks the exact register body `{ email, password }` | The body has no `name` | The body is `{ email, password, name: '' }` because the field was left empty. It still checks the email is sent as typed. |
| `expectBackAtLogin` (US-7 and US-1-T-11, 401 paths) | No Log out button | No "Account" button. The 401 still lands on login. |

## R6. Logo and Back on the account screens

- **Decision**:
  - Show `<img src="/logo.svg" alt="">` above the existing "FridgeWatch" brand line. The image is decorative because the brand name is the text right next to it.
  - Add a ghost "Back" button at the top of each card, with an `ArrowLeft` icon and the accessible name "Back to welcome". Each page gets a new required `onBack` prop.
  - Keep Register's existing "Back to sign in" link and Login's "Create an account" link.
- **Rationale**: This reuses the asset Israel will replace, which has a fixed name, and adds no styles beyond Tailwind classes. Keeping the existing links keeps the US-1-T-9 AC6 tests unchanged.
- **Alternatives considered**: Reusing the `welcome-logo` and `welcome-brand` CSS classes. Rejected because those styles are scoped to the welcome page, which Donovan owns.
