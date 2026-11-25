# Contract: Token Check on `/items` and `/products`

## HTTP API

The source of truth is [`docs/api-contract.md`](../../../docs/api-contract.md) → Auth → Every
`/items` and `/products` request. It is not repeated here so the two cannot drift. This feature
implements it unchanged:

- Guarded: `GET /items`, `POST /items`, `POST /items/batch`, `PATCH /items/{id}`,
  `DELETE /items/{id}`, `GET /products/{barcode}`.
- Not guarded: `POST /auth/register`, `POST /auth/login`.
- Refused: `401`, header `WWW-Authenticate: Bearer`, body `{ "detail": "Not authenticated" }`.
- Read as part of "malformed": a token whose `sub` is not a digit string naming an existing user.
- Another user's item on `PATCH` or `DELETE`: the existing `404 { "detail": "Item not found" }`.

## Backend helpers (`backend/auth.py`)

| Name | Signature | Behavior |
|---|---|---|
| `NOT_AUTHENTICATED_MESSAGE` | `str` | `"Not authenticated"` |
| `read_access_token` | `(token: str) -> int \| None` | User id from a valid token, else `None`. Raises `RuntimeError` if `SECRET_KEY` is unset. |
| `get_current_user_id` | FastAPI dependency `-> int` | The token's user id if it is valid and the user exists, else `HTTPException(401)` as above |

## Frontend (`frontend/src/`)

| Name | Where | Behavior |
|---|---|---|
| `UnauthorizedError` | `api.ts` | `Error` subclass thrown on any `401` from an inventory or product call; keeps that call's message |
| `deleteItem(itemId, { token })` | `api.ts` | `DELETE /items/{id}` with the bearer header; resolves on `204`, throws `UnauthorizedError` on `401`, `Error('Could not delete item. Try again.')` otherwise |
| `getProduct(barcode, { token })` | `services/productApi.ts` | Unchanged, except `401` throws `UnauthorizedError` |
| `DeleteButton` | `components/` | + `token?: string`, `onUnauthorized: () => void` |
| `MarkAsOpenedButton` | `components/` | + `onUnauthorized: () => void` |
| `ScannerPage` | `pages/` | + `token?: string`, `onUnauthorized?: () => void` |
| Login notice | `pages/Login.tsx` (unchanged) | Shows `"Please log in again."` in its `role="status"` notice after a 401 |
