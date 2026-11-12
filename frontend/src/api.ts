import type { FoodItem, NewFoodItem } from '@/types/foodItem'

interface FetchItemsOptions {
  signal?: AbortSignal
  token?: string
}

interface CreateItemOptions {
  token?: string
}

export async function createItem(item: NewFoodItem, { token }: CreateItemOptions = {}): Promise<FoodItem> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error('The inventory service is not configured.')

  const response = await fetch(`${baseUrl}/items`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(item),
  })

  if (!response.ok) {
    throw new Error(response.status === 404
      ? 'The server does not have an add-item endpoint yet.'
      : response.status === 401
        ? 'Please sign in again to add food.'
        : 'Could not add food. Please try again.')
  }

  const created: unknown = await response.json()
  if (!isFoodItem(created)) throw new Error('The inventory service returned an unexpected response.')
  return created
}

function isFoodItem(value: unknown): value is FoodItem {
  if (value === null || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.id === 'number' && typeof item.name === 'string' &&
    ['fridge', 'freezer', 'unknown'].includes(String(item.category)) &&
    ['fresh', 'expiring_soon', 'expired', 'unknown'].includes(String(item.status)) &&
    (item.printed_expiration_date === null || typeof item.printed_expiration_date === 'string') &&
    (item.opened_date === null || typeof item.opened_date === 'string') &&
    (item.shelf_life_days === null || typeof item.shelf_life_days === 'number') &&
    (item.effective_expiration_date === null || typeof item.effective_expiration_date === 'string')
}

export async function fetchItems({ signal, token }: FetchItemsOptions = {}): Promise<FoodItem[]> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
  if (!baseUrl) throw new Error('The inventory service is not configured.')

  const response = await fetch(`${baseUrl}/items`, {
    signal,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  })

  if (!response.ok) {
    throw new Error(response.status === 401
      ? 'Please sign in again to view your refrigerator.'
      : 'Could not load your food. Please try again.')
  }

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
