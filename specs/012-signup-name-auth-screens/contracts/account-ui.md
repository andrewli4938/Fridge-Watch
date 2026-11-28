# UI Contract: Account Screens and Account Menu (US-1-T-14)

This is what tests and `App.tsx` rely on. The HTTP API is unchanged; see `docs/api-contract.md` `POST /auth/register`.

## `registerUser(email, password, name)` in `frontend/src/api.ts`

- Sends `POST {VITE_API_URL}/auth/register` with body `{ email, password, name }`, with `name` as typed.
- Statuses, messages and the return shape `{ id, email }` are unchanged from US-1-T-9.

## `Register` in `frontend/src/pages/Register.tsx`

```ts
interface RegisterProps {
  onSubmit: (email: string, password: string, name: string) => Promise<void>  // name added last
  onBackToLogin: () => void
  onBack: () => void            // new: return to welcome
}
```

| Element | Accessible name / role | Notes |
|---|---|---|
| Name input | label "Name (optional)" | `autoComplete="name"`, 16px text |
| Email input | label "Email" | unchanged name; 16px text |
| Password input | label "Password" | unchanged name; 16px text |
| Submit | button "Create account" | unchanged |
| Back | button "Back to welcome" | new; calls `onBack` |
| Back to sign in | button "Back to sign in" | unchanged |
| Logo | `img` with `alt=""` (presentation) | `/logo.svg` |

## `Login` in `frontend/src/pages/Login.tsx`

Existing props, plus `onBack: () => void`. It gains the same "Back to welcome" button and logo, and 16px inputs. Labels "Email" and "Password" and the button "Sign in" are unchanged.

## `AccountMenu` in `frontend/src/components/AccountMenu.tsx`

```ts
interface AccountMenuProps {
  onLogout: () => void
}
```

| Element | Role / name | Behavior |
|---|---|---|
| Trigger | button "Account", `aria-haspopup="menu"` | at least 44px tall; opens the menu |
| Item | menuitem "Log out" | calls `onLogout` once and closes the menu |
| Popup | menu | closes on Escape or an outside tap without calling `onLogout` |

`LogoutButton` is removed. `App.tsx` renders `<AccountMenu onLogout={() => signOut(null)} />` in the header on every signed-in screen.
