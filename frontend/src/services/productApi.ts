import { UnauthorizedError } from '@/api'

export interface ProductResponse {
  barcode: string
  name: string
  food_type: string | null
}

export interface GetProductOptions {
  signal?: AbortSignal
  token?: string
}

export async function getProduct(
  barcode: string,
  options: GetProductOptions = {}
): Promise<ProductResponse> {
  const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '') ?? ''

  const response = await fetch(`${baseUrl}/products/${encodeURIComponent(barcode)}`, {
    signal: options.signal,
    headers: options.token ? { Authorization: `Bearer ${options.token}` } : undefined,
  })

  if (response.status === 404) {
    const error = new Error('Product not found') as Error & { status?: number }
    error.status = 404
    throw error
  }

  if (response.status === 401) throw new UnauthorizedError('Please log in again.')

  if (!response.ok) {
    const error = new Error(`Product lookup failed with status ${response.status}`) as Error & {
      status?: number
    }
    error.status = response.status
    throw error
  }

  const data = (await response.json()) as {
    barcode?: string
    name?: string
    food_type?: string | null
  }

  return {
    barcode: data.barcode || barcode,
    name: data.name || '',
    food_type: data.food_type ?? null,
  }
}
