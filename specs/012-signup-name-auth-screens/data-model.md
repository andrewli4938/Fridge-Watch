# Data Model: Name at Sign-up and Account Screen Tidy-up (US-1-T-14)

There is no new stored data. The `users.name` column (nullable) and its trimming already come from US-1-T-13.

## Register form state (`Register.tsx`, local)

| Field | Type | Initial | Rules |
|---|---|---|---|
| `name` | string | `''` | Optional. Sent as typed; the server trims it and stores blank as `null`. Kept after a failed submit. |
| `email` | string | `''` | Unchanged. Kept after a failed submit. |
| `password` | string | `''` | Unchanged. Kept after a failed submit, as today. |
| `isSubmitting` | boolean | `false` | Unchanged. Blocks double submit. |
| `submitError` | string \| null | `null` | Unchanged. |

## Register request body

`{ "email": string, "password": string, "name": string }`. `name` is always present, possibly `""`. The contract allows the field to be omitted, `null` or blank, and treats all three as no name.

## Signed-out view (`App.tsx` `view`)

States: `welcome` | `login` | `register`.

| From | Event | To |
|---|---|---|
| any signed-in screen | Account → Log out | `welcome` (**changed**, was `login`) |
| any signed-in screen | a request refused with 401 | `login` with "Please log in again." (unchanged; Rin's task) |
| `login` | Back | `welcome` (**new**) |
| `register` | Back | `welcome` (**new**) |
| `welcome` | Sign in / Create account | `login` / `register` (unchanged) |
| `login` | Create an account | `register` (unchanged) |
| `register` | Back to sign in | `login` (unchanged) |
| `register` | created (201) | `login` with email prefilled and "Account created" notice (unchanged) |

## Account menu state (`AccountMenu.tsx`)

`open: boolean`. Base UI manages it internally. The trigger opens the menu. Escape, an outside tap, or choosing an item closes it. Choosing "Log out" calls `onLogout()` once.
