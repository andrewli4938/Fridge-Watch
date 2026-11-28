---

description: "Task list for US-1-T-14: name at sign-up and account screen tidy-up"
---

# Tasks: Name at Sign-up and Account Screen Tidy-up (US-1-T-14)

**Input**: Design documents from `specs/012-signup-name-auth-screens/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md), [data-model.md](data-model.md), [contracts/account-ui.md](contracts/account-ui.md), [quickstart.md](quickstart.md)

**Tests**: Required. This is graded task US-1-T-14. Constitution III and AGENTS rule 4 require at least one test per acceptance criterion, with names starting `US-1-T-14`, and each test must fail before its implementation exists. When `/task-file US-1-T-14` numbers the acceptance criteria, add the `ACn` to each test name (e.g. `it('US-1-T-14 AC2 ...')`).

**Organization**: Tasks are grouped by the spec's user stories. These `tasks.md` steps are for `/speckit-implement` only and are never tracked as issues (AGENTS rule 5).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 = name at sign-up, US2 = account screens, US3 = Account menu and Log out
- All paths are relative to the repository root. Run frontend commands from `frontend/`.

---

## Phase 1: Setup

**Purpose**: Start from the graded branch and a green baseline.

- [X] T001 Confirm the branch is `task/US-1-T-14` and that its first commit is `docs/tasks/sprint-4/US-1-T-14.md` alone, tagged `US-1-T-14-base` (`git log --oneline --reverse origin/main..`). Then run `npx vitest run` in `frontend/` and note that every existing test passes before any change.

---

## Phase 2: Foundational

**Purpose**: None. The three stories share no new code. US1 and US2 both edit `frontend/src/pages/Register.tsx` and `frontend/src/App.tsx`, so run them in order, not in parallel.

---

## Phase 3: User Story 1 - Give my name when I create an account (Priority: P1) 🎯 MVP

**Goal**: The create-account screen has an optional Name field, and its value reaches `POST /auth/register`.

**Independent Test**: Create one account with the name "  Sam  " and one with Name empty. Both succeed, and `GET /me` returns `"Sam"` and `null` (quickstart steps 1–3).

### Tests for User Story 1 (write first, see them fail)

- [X] T002 [P] [US1] In `frontend/src/api.test.ts`, add `it('US-1-T-14 registerUser sends the name as typed with the email and password')`. Call `registerUser('sam@example.com', 'password123', '  Sam  ')` and check that fetch got body `JSON.stringify({ email: 'sam@example.com', password: 'password123', name: '  Sam  ' })`. Per research R1, the name is "sent as typed; the server trims it and stores blank as `null`".
- [X] T003 [P] [US1] In `frontend/src/pages/Register.test.tsx`, add a `describe('Register (US-1-T-14)')` block with these tests:
  - (a) A field labelled `Name (optional)` exists with `autocomplete="name"`.
  - (b) Typing a name, email and password, then pressing "Create account", calls `onSubmit('sam@example.com', 'password123', 'Sam')`.
  - (c) Leaving Name empty calls `onSubmit(email, password, '')` and shows no `alert`.
  - (d) When `onSubmit` rejects, the `alert` shows its message and Name, Email and Password keep their values.

  Pass `onBack={vi.fn()}` in the new renders.
- [X] T004 [US1] In `frontend/src/App.test.tsx` (US-1-T-9 register describe block):
  - Add `it('US-1-T-14 creating an account with a name sends it and continues to sign-in')`. Fill Name `Sam` and check the `/auth/register` body includes `"name":"Sam"`. Then check that "Account created. Sign in to continue." shows with the email prefilled.
  - Update the existing exact-body assertion (`JSON.stringify({ email: 'Sam@Example.com', password: 'password123' })`) to `{ email: 'Sam@Example.com', password: 'password123', name: '' }`, per research R5. Keep its "email sent as typed" check.

### Implementation for User Story 1

- [X] T005 [P] [US1] In `frontend/src/api.ts`, change `registerUser(email: string, password: string)` to `registerUser(email: string, password: string, name: string)` and send `JSON.stringify({ email, password, name })`. Statuses, messages and the `{ id, email }` return shape stay unchanged.
- [X] T006 [US1] In `frontend/src/pages/Register.tsx`:
  - Add `const [name, setName] = useState('')`.
  - Before Email, add a `<label htmlFor="register-name">Name (optional)</label>` and its input: `id="register-name"`, `name="name"`, `type="text"`, `autoComplete="name"`, `autoCapitalize="words"`, `enterKeyHint="next"`, styled like the other inputs.
  - Change `onSubmit` in `RegisterProps` to `(email: string, password: string, name: string) => Promise<void>` and call `onSubmit(email, password, name)`.
  - Don't reset any field on failure.
- [X] T007 [US1] In `frontend/src/App.tsx`, change the `Register` `onSubmit` to `async (email, password, name) => { const user = await registerUser(email, password, name); ... }`, with the rest unchanged.
- [X] T008 [US1] Run `npx vitest run src/api.test.ts src/pages/Register.test.tsx src/App.test.tsx` in `frontend/`. T002–T004 should now pass and nothing else should fail.

**Checkpoint**: A name typed at sign-up is stored. This is a releasable MVP.

---

## Phase 4: User Story 2 - Account screens match the redesign (Priority: P2)

**Goal**: Sign-in and create-account show the logo and brand, have a "Back to welcome" action, use 16px and 48px controls, and set mobile keyboard and autofill hints (research R4, R6).

**Independent Test**: At 390 × 844, open each screen from welcome. Check the logo and brand show, Back returns to welcome, nothing scrolls sideways, and tapping a field on iPhone doesn't zoom (quickstart steps 4–5).

### Tests for User Story 2 (write first, see them fail)

- [X] T009 [P] [US2] In `frontend/src/pages/Register.test.tsx`, add `US-1-T-14` tests:
  - (a) The button `Back to welcome` calls `onBack` once.
  - (b) An `img` with `src="/logo.svg"` and `alt=""` is shown.
  - (c) The Name, Email and Password inputs each have the classes `text-base` and `h-12`. These are 16px text, which prevents iOS zoom, and 48px height.
  - (d) Email has `autocapitalize="none"`.

  Add `onBack={vi.fn()}` to the existing US-1-T-9 renders in this file, because the prop is now required. Change only that; don't touch their assertions.
- [X] T010 [P] [US2] In `frontend/src/pages/Login.test.tsx`, add the same four `US-1-T-14` tests for Login, with inputs Email and Password. Add `onBack={vi.fn()}` to the existing renders, and change only that.
- [X] T011 [US2] In `frontend/src/App.test.tsx`, add `it('US-1-T-14 Back on sign-in and on create account returns to the welcome page')`. From welcome, choose Sign in, then `Back to welcome`, and check the welcome heading "Know what’s fresh. Use what you have." shows. Repeat from Create account.

### Implementation for User Story 2

- [X] T012 [US2] In `frontend/src/pages/Register.tsx`:
  - Add the prop `onBack: () => void`.
  - At the top of the card, add `<Button type="button" variant="ghost" className="-ml-2 mb-4 h-11" onClick={onBack} aria-label="Back to welcome"><ArrowLeft aria-hidden="true" />Back</Button>`, with `ArrowLeft` from `lucide-react`.
  - Above the "FridgeWatch" line, add `<img src="/logo.svg" alt="" className="mb-4 h-12 w-auto" />`.
  - On every input, change `h-11` to `h-12` and `text-sm` to `text-base`.
  - Make the submit button `h-12 text-base`.
  - On Email, add `autoCapitalize="none"` and `spellCheck={false}`.
- [X] T013 [P] [US2] In `frontend/src/pages/Login.tsx`, make the same changes as T012: an `onBack` prop, the Back button, the logo, `h-12 text-base` inputs and submit, and Email `autoCapitalize="none"` and `spellCheck={false}`. Keep the labels "Email" and "Password", the button "Sign in" and the link "Create an account".
- [X] T014 [US2] In `frontend/src/App.tsx`, pass `onBack={() => { setNotice(null); setView('welcome') }}` to both `Login` and `Register`.
- [X] T015 [US2] Run `npx vitest run src/pages src/App.test.tsx` in `frontend/`. T009–T011 should pass and so should the existing US-1-T-9 and US-1-T-10 page tests.

**Checkpoint**: Both account screens follow the redesign. US1 still works.

---

## Phase 5: User Story 3 - Log out from the Account menu (Priority: P3)

**Goal**: A top-bar "Account" menu holds "Log out" on every signed-in screen. Log out signs out the same way as today and shows the welcome page. A 401 still lands on sign-in (research R2, R3).

**Independent Test**: Sign in, then open Account and choose Log out. The welcome page shows, and a reload stays there with no `/items` request (quickstart steps 6–8).

### Tests for User Story 3 (write first, see them fail)

- [X] T016 [P] [US3] Create `frontend/src/components/AccountMenu.test.tsx` with `US-1-T-14` tests:
  - (a) A button `Account` with `aria-haspopup="menu"` is shown, and no `menuitem` is in the document yet.
  - (b) `fireEvent.click` on Account shows `menuitem` `Log out`.
  - (c) Choosing it calls `onLogout` once and the menu closes.
  - (d) Pressing Escape on the open menu closes it, and `onLogout` is not called.

  This is also the research R2 spike. If `fireEvent.click` doesn't open the menu in jsdom, try `fireEvent.mouseDown` and then `fireEvent.click`. Stop and ask after 3 attempts (AGENTS "Stop and ask").
- [X] T017 [US3] In `frontend/src/App.test.tsx`, add a helper `function logOut() { fireEvent.click(screen.getByRole('button', { name: 'Account' })); fireEvent.click(screen.getByRole('menuitem', { name: 'Log out' })) }`, with an option for `hidden: true` lookups. Then add these tests:
  - `US-1-T-14 the Account menu replaces the Log out button on inventory, scanner and review`. Check there's an Account button and no `button` named `/log out/i` on each screen.
  - `US-1-T-14 Log out shows the welcome page and a reload stays signed out`. Check the welcome heading shows, the saved token is null, and a reload makes no new `/items` call.
  - `US-1-T-14 a refused token still returns to sign-in with the notice`. Reuse an existing 401 flow and check "Please log in again." shows on the login form.
- [X] T018 [US3] In `frontend/src/App.test.tsx`, update the existing tests listed in research R5. Don't remove or weaken any assertion.
  - Where `findByRole('button', { name: /log out/i })` marks "signed in", use `findByRole('button', { name: 'Account' })` instead.
  - Where `queryByRole('button', { name: /log out/i })` marks "not signed in", query `Account` instead. This includes `expectBackAtLogin`.
  - Replace direct Log out clicks with `logOut()`. US-1-T-11 AC10 uses the `hidden: true` variant.
  - In US-1-T-9 AC7, after `logOut()` choose `Sign in` on the welcome page before checking the notice is gone and Email is empty.

### Implementation for User Story 3

- [X] T019 [P] [US3] Create `frontend/src/components/AccountMenu.tsx`, exporting `AccountMenu({ onLogout }: AccountMenuProps)`.
  - Use `Menu` from `@base-ui/react/menu`.
  - `Menu.Trigger` is `render={<Button variant="outline" className="h-11 px-3" />}` and contains `<CircleUserRound aria-hidden="true" />Account`.
  - Then `Menu.Portal`, `Menu.Positioner` with `sideOffset={8}` and `align="end"`, `Menu.Popup` (`className="min-w-40 rounded-lg border bg-popover p-1 text-popover-foreground shadow-md"`), and `Menu.Item` with `onClick={onLogout}` (`className="flex h-11 cursor-default items-center gap-2 rounded-md px-3 text-sm outline-none data-highlighted:bg-muted"`) containing `<LogOut aria-hidden="true" />Log out`.
  - Icons come from `lucide-react`. Don't edit `frontend/src/components/ui/`.
- [X] T020 [US3] In `frontend/src/App.tsx`:
  - Replace the `LogoutButton` import and usage with `<AccountMenu onLogout={() => signOut(null)} />`.
  - In `signOut`, change `setView('login')` to `setView(loginNotice === null ? 'welcome' : 'login')`, with a comment that the 401 path stays on login for Rin's session task.
- [X] T021 [US3] Delete `frontend/src/components/LogoutButton.tsx`, after confirming with `grep -rn LogoutButton frontend/src` that only `App.tsx` used it.
- [X] T022 [US3] Run `npx vitest run` in `frontend/`. The whole suite should pass, including T016–T018.

**Checkpoint**: All three stories work together.

---

## Phase 6: Polish & Cross-Cutting

- [X] T023 In `frontend/`, run `npm run lint && npm run typecheck && npx vitest run && npm run build` and fix only what this task caused.
- [ ] T024 Run the manual checks in `specs/012-signup-name-auth-screens/quickstart.md`: steps 1–8 in dev tools at 390 × 844, and steps 4 and 6–7 in iPhone Safari.
- [ ] T025 Before opening the PR, tell Rin in the group chat that `signOut` in `frontend/src/App.tsx` now sends Log out to welcome and leaves the 401 path to them, so whoever merges second resolves the one-line conflict.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (T001)** comes first. The `-base` commit must exist before any code.
- **US1 (T002–T008)**, then **US2 (T009–T015)**, then **US3 (T016–T022)**, in that order. US1 and US2 share `Register.tsx` and `App.tsx`, and all three share `App.tsx` and `App.test.tsx`.
- **Polish (T023–T025)** comes after all three stories.

### Within Each Story

- Write the tests first and run them to see them fail, then implement, then run them again to see them pass.
- `api.ts` (T005) comes before `App.tsx` (T007). Page props (T012, T013) come before `App.tsx` wiring (T014). `AccountMenu.tsx` (T019) comes before `App.tsx` (T020) and before deleting `LogoutButton` (T021).

### Parallel Opportunities

- US1: T002 and T003 (different test files). T005 can run alongside T006.
- US2: T009 and T010. T013 alongside T012.
- US3: T016 alongside T017 and T018 (different files). T019 alongside the App test edits.

## Parallel Example: User Story 2

```bash
Task: "T009 Register US-1-T-14 redesign tests in frontend/src/pages/Register.test.tsx"
Task: "T010 Login US-1-T-14 redesign tests in frontend/src/pages/Login.test.tsx"
# then
Task: "T012 Register redesign in frontend/src/pages/Register.tsx"
Task: "T013 Login redesign in frontend/src/pages/Login.tsx"
```

## Implementation Strategy

1. **MVP = US1.** A stored name is what the Sprint 4 "done when" and Donovan's "Welcome back, [name]" depend on. Commit and push after T008.
2. **Then US2**, the visual pass, which has low risk.
3. **Then US3.** It touches the most existing tests, and its menu spike (T016) is the one unknown. If it gets stuck, US1 and US2 can still ship and the Log out move can be raised at standup.
4. Make small commits per story on `task/US-1-T-14`. Never amend, rebase or force-push. Bring in `main` with `git merge origin/main`.

## Notes

- Every `US-1-T-14` test must fail without its implementation. Check this by running it before the implementation step.
- `/speckit-implement` should be given story ranges, e.g. `T002-T008 only`.
