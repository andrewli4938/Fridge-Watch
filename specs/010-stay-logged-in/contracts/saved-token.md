# Contract: Saved Token

## HTTP API

Unchanged. [`docs/api-contract.md`](../../../docs/api-contract.md) → Auth → The token already says
the frontend "stores it and sends it, and never reads the claims". This feature adds where it is
stored; it sends the same `Authorization: Bearer <access_token>` header as before.

## Frontend helper (`frontend/src/lib/savedToken.ts`)

| Name | Signature | Behavior |
|---|---|---|
| `readSavedToken` | `() => string \| null` | The saved token, or `null` if none, empty, or storage cannot be read. Never throws. |
| `saveToken` | `(token: string) => void` | Saves the token, replacing any earlier one. Does nothing if storage cannot be written. Never throws. |
| `clearSavedToken` | `() => void` | Removes the saved token. Does nothing if storage cannot be written. Never throws. |

Storage key: `fridgewatch.accessToken`.

## App behavior (`frontend/src/App.tsx`)

| Event | Saved token afterwards | Screen |
|---|---|---|
| Open the app, no saved token | none | Login page |
| Open the app, saved token, `GET /items` → `200` | kept | Inventory with that account's food |
| Open the app, saved token, `GET /items` → `401` | cleared | Login page, notice "Please log in again." |
| Open the app, saved token, server unreachable | kept | Inventory load error with Retry |
| Sign in | the new token | Inventory |
| "Log out" | cleared | Login page |
| Any later `401` | cleared | Login page, notice "Please log in again." |
