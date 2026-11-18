# Contract: Register

## HTTP API

The source of truth is [`docs/api-contract.md`](../../../docs/api-contract.md) → Auth →
`POST /auth/register`. It is not repeated here so the two cannot drift. This feature implements it
unchanged:

- Request `{ "email", "password" }`; no token needed.
- `201` `{ "id", "email" }` · `400` bad email · `400` short password · `409` duplicate (any case).
- Exact `detail` strings as listed in the contract.
- Not covered by the contract: a missing or non-string field gets FastAPI's default `422`. The
  frontend shows its fallback message for it.

## UI contract (frontend)

### `Login` page (`frontend/src/pages/Login.tsx`), new props

| Prop | Type | Meaning |
|---|---|---|
| `onCreateAccount` | `() => void` | Called by the "Create an account" link |
| `notice` | `string \| null` (optional) | Success message shown above the form, e.g. "Account created. Sign in to continue." |
| `initialEmail` | `string` (optional) | Starting value of the email field |

### `Register` page (`frontend/src/pages/Register.tsx`)

| Prop | Type | Meaning |
|---|---|---|
| `onSubmit` | `(email: string, password: string) => Promise<void>` | Rejects with an `Error` whose message is shown |
| `onBackToLogin` | `() => void` | Called by the "Back to sign in" link |

Behaviour:

- A `<form noValidate>` with email (`type="email"`, `autoComplete="email"`) and password
  (`type="password"`, `autoComplete="new-password"`) fields, and a submit button. No browser
  validation, so the server's messages are the ones the user sees.
- The button is disabled while a submission is in progress.
- On rejection: the error message appears in a `role="alert"` element; the email keeps its value.

### `registerUser` (`frontend/src/api.ts`)

`registerUser(email: string, password: string): Promise<{ id: number; email: string }>`

- `201` → resolves with `{ id, email }`.
- `400` / `409` → rejects with `Error(detail)` from the response body.
- Anything else, or no `VITE_API_URL` → rejects with
  `Error("Could not create your account. Please try again.")`.
