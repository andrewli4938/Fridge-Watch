import type { CustomCategory, FoodCategory, FoodItem, NewBatchItem, NewFoodItem, UpdateFoodItem } from '@/types/foodItem'

// Thrown on any 401 from an authenticated call, so the app can return to login.
export class UnauthorizedError extends Error {}

interface AuthenticatedRequestOptions {
  signal?: AbortSignal
  token?: string
}

export interface CurrentUser {
  id: number
  email: string
  name: string | null
}

export async function fetchCurrentUser({ signal, token }: AuthenticatedRequestOptions = {}): Promise<CurrentUser> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error('The profile service is not configured.')

  const response = await fetch(`${baseUrl}/me`, {
    signal,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  })

  if (response.status === 401) throw new UnauthorizedError('Please sign in again.')
  if (!response.ok) throw new Error('Could not load your profile.')

  const user: unknown = await response.json().catch(() => null)
  if (user === null || typeof user !== 'object') throw new Error('Could not load your profile.')
  const fields = user as Record<string, unknown>
  if (typeof fields.id !== 'number' || typeof fields.email !== 'string' ||
      (fields.name !== null && typeof fields.name !== 'string')) {
    throw new Error('Could not load your profile.')
  }
  return user as CurrentUser
}

interface CreateItemOptions {
  token?: string
  // Cancels the request, for example when the user signs out while it is still loading.
  signal?: AbortSignal
}

export async function createItem(item: NewFoodItem, { token, signal }: CreateItemOptions = {}): Promise<FoodItem> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error('The inventory service is not configured.')

  const response = await fetch(`${baseUrl}/items`, {
    signal,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(item),
  })

  if (response.status === 401) throw new UnauthorizedError('Please sign in again to add food.')
  if (!response.ok) {
    throw new Error(response.status === 404
      ? 'The server does not have an add-item endpoint yet.'
      : 'Could not add food. Please try again.')
  }

  const created: unknown = await response.json()
  if (!isFoodItem(created)) throw new Error('The inventory service returned an unexpected response.')
  return created
}

const SAVE_FAILED_MESSAGE = 'Could not save your food. Please try again.'

// Saves every reviewed row in one request; a row with quantity 3 comes back as 3 items.
export async function createItemsBatch(items: NewBatchItem[], { token, signal }: CreateItemOptions = {}): Promise<FoodItem[]> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error(SAVE_FAILED_MESSAGE)

  let response: Response
  try {
    response = await fetch(`${baseUrl}/items/batch`, {
      signal,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(items),
    })
  } catch {
    throw new Error(SAVE_FAILED_MESSAGE)
  }

  if (response.status === 401) throw new UnauthorizedError('Please sign in again to save your food.')
  if (!response.ok) throw new Error(SAVE_FAILED_MESSAGE)

  let created: unknown
  try {
    created = await response.json()
  } catch {
    // The body was not JSON, for example an HTML error page from a proxy.
    throw new Error(SAVE_FAILED_MESSAGE)
  }
  if (!Array.isArray(created) || !created.every(isFoodItem)) throw new Error(SAVE_FAILED_MESSAGE)
  return created
}

function isFoodItem(value: unknown): value is FoodItem {
  if (value === null || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.id === 'number' && typeof item.name === 'string' &&
    ['fridge', 'freezer'].includes(String(item.category)) &&
    (item.category_id === undefined || item.category_id === null || typeof item.category_id === 'number') &&
    ['fresh', 'expiring_soon', 'expired', 'unknown'].includes(String(item.status)) &&
    (item.printed_expiration_date === null || typeof item.printed_expiration_date === 'string') &&
    (item.opened_date === null || typeof item.opened_date === 'string') &&
    (item.shelf_life_days === null || typeof item.shelf_life_days === 'number') &&
    (item.effective_expiration_date === null || typeof item.effective_expiration_date === 'string')
}

export async function fetchItems({ signal, token }: AuthenticatedRequestOptions = {}): Promise<FoodItem[]> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error('The inventory service is not configured.')

  const response = await fetch(`${baseUrl}/items`, {
    signal,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  })

  if (response.status === 401) throw new UnauthorizedError('Please sign in again to view your refrigerator.')
  if (!response.ok) throw new Error('Could not load your food. Please try again.')

  const items: unknown = await response.json()
  if (!Array.isArray(items) || !items.every((item) =>
    item !== null && typeof item === 'object' &&
    typeof item.id === 'number' && typeof item.name === 'string' &&
    ['fresh', 'expiring_soon', 'expired', 'unknown'].includes(item.status) &&
    (item.effective_expiration_date === null || typeof item.effective_expiration_date === 'string')
  )) {
    throw new Error('The inventory service returned an unexpected response.')
  }
  return items as FoodItem[]
}

export async function markItemOpened(itemId: number, { token, signal }: CreateItemOptions = {}): Promise<FoodItem> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error('The inventory service is not configured.')

  // A date-only API field represents the user's calendar day, not the UTC day.
  const today = new Date()
  const openedDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0'),
  ].join('-')

  let response: Response
  try {
    response = await fetch(`${baseUrl}/items/${itemId}`, {
      signal,
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ opened_date: openedDate }),
    })
  } catch {
    throw new Error('Could not mark this item as opened. Please try again.')
  }

  if (response.status === 401) throw new UnauthorizedError('Please sign in again to mark food as opened.')
  if (!response.ok) throw new Error('Could not mark this item as opened. Please try again.')

  const updated: unknown = await response.json()
  if (!isFoodItem(updated) || updated.id !== itemId) {
    throw new Error('The inventory service returned an unexpected response.')
  }
  return updated
}

const UPDATE_FAILED_MESSAGE = 'Could not save changes. Please try again.'

export async function updateItem(
  itemId: number,
  changes: UpdateFoodItem,
  { token, signal }: CreateItemOptions = {},
): Promise<FoodItem> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error(UPDATE_FAILED_MESSAGE)

  let response: Response
  try {
    response = await fetch(`${baseUrl}/items/${itemId}`, {
      signal,
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify(changes),
    })
  } catch {
    throw new Error(UPDATE_FAILED_MESSAGE)
  }

  if (response.status === 401) throw new UnauthorizedError('Please sign in again to edit food.')
  if (!response.ok) throw new Error(UPDATE_FAILED_MESSAGE)

  const updated: unknown = await response.json().catch(() => null)
  if (!isFoodItem(updated) || updated.id !== itemId) throw new Error(UPDATE_FAILED_MESSAGE)
  return updated
}

const DELETE_FAILED_MESSAGE = 'Could not delete item. Try again.'

export async function deleteItem(itemId: number, { token, signal }: CreateItemOptions = {}): Promise<void> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error(DELETE_FAILED_MESSAGE)

  let response: Response
  try {
    response = await fetch(`${baseUrl}/items/${itemId}`, {
      signal,
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
  } catch {
    throw new Error(DELETE_FAILED_MESSAGE)
  }

  if (response.status === 401) throw new UnauthorizedError(DELETE_FAILED_MESSAGE)
  if (!response.ok) throw new Error(DELETE_FAILED_MESSAGE)
}

export interface RegisteredUser {
  id: number
  email: string
}

const REGISTER_FALLBACK_MESSAGE = 'Could not create your account. Please try again.'

// The name is sent as typed: the server trims it and stores a blank one as null (US-1-T-13).
export async function registerUser(email: string, password: string, name: string): Promise<RegisteredUser> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error(REGISTER_FALLBACK_MESSAGE)

  let response: Response
  try {
    response = await fetch(`${baseUrl}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name }),
    })
  } catch {
    // Network failure: the server could not be reached.
    throw new Error(REGISTER_FALLBACK_MESSAGE)
  }

  // 400 and 409 carry a user-facing message from the API contract; show it as-is.
  if (response.status === 400 || response.status === 409) {
    const body: unknown = await response.json().catch(() => null)
    const detail = body !== null && typeof body === 'object' ? (body as Record<string, unknown>).detail : null
    throw new Error(typeof detail === 'string' ? detail : REGISTER_FALLBACK_MESSAGE)
  }

  if (response.status !== 201) throw new Error(REGISTER_FALLBACK_MESSAGE)

  // A body that is not JSON becomes null, so it fails the shape check below.
  const user: unknown = await response.json().catch(() => null)
  if (!isRegisteredUser(user)) throw new Error(REGISTER_FALLBACK_MESSAGE)
  return user
}

function isRegisteredUser(value: unknown): value is RegisteredUser {
  if (value === null || typeof value !== 'object') return false
  const user = value as Record<string, unknown>
  return typeof user.id === 'number' && typeof user.email === 'string'
}

const LOGIN_FALLBACK_MESSAGE = 'Could not sign in. Please try again.'

export async function loginUser(email: string, password: string): Promise<string> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error(LOGIN_FALLBACK_MESSAGE)

  let response: Response
  try {
    response = await fetch(`${baseUrl}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })
  } catch {
    // Network failure: the server could not be reached.
    throw new Error(LOGIN_FALLBACK_MESSAGE)
  }

  // A body that is not JSON becomes null, so the checks below fall back to the generic message.
  const body: unknown = await response.json().catch(() => null)
  const fields = body !== null && typeof body === 'object' ? (body as Record<string, unknown>) : {}

  // 401 carries the contract's "Incorrect email or password." message; show it as-is.
  if (response.status === 401) {
    throw new Error(typeof fields.detail === 'string' ? fields.detail : LOGIN_FALLBACK_MESSAGE)
  }

  if (response.status !== 200 || typeof fields.access_token !== 'string') {
    throw new Error(LOGIN_FALLBACK_MESSAGE)
  }
  return fields.access_token
}

function isCustomCategory(value: unknown): value is CustomCategory {
  if (value === null || typeof value !== 'object') return false
  const cat = value as Record<string, unknown>
  return typeof cat.id === 'number' &&
    typeof cat.name === 'string' &&
    (cat.parent === 'fridge' || cat.parent === 'freezer')
}

export async function fetchCategories({ signal, token }: AuthenticatedRequestOptions = {}): Promise<CustomCategory[]> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error('The inventory service is not configured.')

  const response = await fetch(`${baseUrl}/categories`, {
    signal,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  })

  if (response.status === 401) throw new UnauthorizedError('Please sign in again to view your categories.')
  if (!response.ok) throw new Error('Could not load categories. Please try again.')

  const data: unknown = await response.json()
  if (!Array.isArray(data) || !data.every(isCustomCategory)) {
    throw new Error('The inventory service returned an unexpected response.')
  }
  return data
}

const CREATE_CATEGORY_FAILED_MESSAGE = 'Could not create category. Please try again.'

export async function createCategory(
  name: string,
  parent: FoodCategory,
  { token, signal }: CreateItemOptions = {},
): Promise<CustomCategory> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error(CREATE_CATEGORY_FAILED_MESSAGE)

  let response: Response
  try {
    response = await fetch(`${baseUrl}/categories`, {
      signal,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ name, parent }),
    })
  } catch {
    throw new Error(CREATE_CATEGORY_FAILED_MESSAGE)
  }

  if (response.status === 401) throw new UnauthorizedError('Please sign in again to create a category.')
  if (response.status === 400 || response.status === 409) {
    const body: unknown = await response.json().catch(() => null)
    const detail = body !== null && typeof body === 'object' ? (body as Record<string, unknown>).detail : null
    throw new Error(typeof detail === 'string' ? detail : CREATE_CATEGORY_FAILED_MESSAGE)
  }
  if (response.status !== 201) throw new Error(CREATE_CATEGORY_FAILED_MESSAGE)

  const created: unknown = await response.json().catch(() => null)
  if (!isCustomCategory(created)) throw new Error(CREATE_CATEGORY_FAILED_MESSAGE)
  return created
}

const DELETE_CATEGORY_FAILED_MESSAGE = 'Could not delete category. Please try again.'

export async function deleteCategory(
  categoryId: number,
  { token, signal }: CreateItemOptions = {},
): Promise<void> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error(DELETE_CATEGORY_FAILED_MESSAGE)

  let response: Response
  try {
    response = await fetch(`${baseUrl}/categories/${categoryId}`, {
      signal,
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
  } catch {
    throw new Error(DELETE_CATEGORY_FAILED_MESSAGE)
  }

  if (response.status === 401) throw new UnauthorizedError('Please sign in again to delete a category.')
  if (!response.ok) throw new Error(DELETE_CATEGORY_FAILED_MESSAGE)
}

const GOOGLE_FALLBACK_MESSAGE = 'Could not sign in with Google. Please try again.'

// Trades the credential from Google's button for our own access token (US-1-T-15).
// Every failure shows the same message: the person can only try again.
export async function googleSignIn(credential: string): Promise<string> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error(GOOGLE_FALLBACK_MESSAGE)

  let response: Response
  try {
    response = await fetch(`${baseUrl}/auth/google`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential }),
    })
  } catch {
    throw new Error(GOOGLE_FALLBACK_MESSAGE)
  }

  // A body that is not JSON becomes null, so the check below fails.
  const body: unknown = await response.json().catch(() => null)
  const token = body !== null && typeof body === 'object' ? (body as Record<string, unknown>).access_token : null
  if (response.status !== 200 || typeof token !== 'string') throw new Error(GOOGLE_FALLBACK_MESSAGE)
  return token
}
