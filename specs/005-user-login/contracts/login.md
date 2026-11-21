# Contract: Login

## HTTP API

The source of truth is [`docs/api-contract.md`](../../../docs/api-contract.md) → Auth →
`POST /auth/login` and → The token. It is not repeated here so the two cannot drift. This feature
implements it unchanged:

- Request `{ "email", "password" }`; no token needed.
- `200` `{ "access_token": "<JWT>", "token_type": "bearer" }`.
- `401` `{ "detail": "Incorrect email or password." }` for an unknown email or a wrong password.
- Not covered by the contract: a missing or non-string field gets FastAPI's default `422`. The
  frontend shows its fallback message for it.

## Frontend API (`frontend/src/api.ts`)

| Function | Resolves | Rejects with an `Error` whose message is |
|---|---|---|
| `loginUser(email: string, password: string)` | the `access_token` string | the `401` `detail`, or "Could not sign in. Please try again." for anything else |

## UI contract

`Login` page props are unchanged; `onSubmit` rejecting with an `Error` already shows its message.
`App` now calls `loginUser` in `onSubmit` and passes the token to `fetchItems` and `createItem`.
