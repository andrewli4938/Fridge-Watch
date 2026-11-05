import type { FoodItem } from '@/types/foodItem'

interface FetchItemsOptions {
  signal?: AbortSignal
  token?: string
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
