import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { getProduct } from './productApi'
import { UnauthorizedError } from '@/api'

describe('productApi (US-9-T-5: Real Endpoint)', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.restoreAllMocks()
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('US-9-T-5: AC 3 - fetches product from GET /products/{barcode} and returns product data', async () => {
    const mockResponse = {
      barcode: '012345678901',
      name: 'Organic Greek Yogurt',
      food_type: 'dairy',
    }

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue(mockResponse),
    } as unknown as Response)

    const product = await getProduct('012345678901')

    expect(globalThis.fetch).toHaveBeenCalledTimes(1)
    const callUrl = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string
    expect(callUrl).toContain('/products/012345678901')
    expect(product).toEqual({
      barcode: '012345678901',
      name: 'Organic Greek Yogurt',
      food_type: 'dairy',
    })
  })

  it('US-9-T-5: AC 4 - throws 404 error when product is not found in backend', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 404,
      json: vi.fn().mockResolvedValue({ detail: 'Not found' }),
    } as unknown as Response)

    await expect(getProduct('999999999999')).rejects.toMatchObject({
      status: 404,
    })
  })

  it('US-9-T-5: AC 5 - throws when a network error occurs during product lookup', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))

    await expect(getProduct('012345678901')).rejects.toThrow('Failed to fetch')
  })
})

describe('productApi token checks (US-1-T-11)', () => {
  const originalFetch = globalThis.fetch

  afterEach(() => {
    globalThis.fetch = originalFetch
  })

  it('US-1-T-11 AC9 getProduct throws UnauthorizedError on 401', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: vi.fn().mockResolvedValue({ detail: 'Not authenticated' }),
    } as unknown as Response)

    await expect(getProduct('012345678901', { token: 'old' })).rejects.toBeInstanceOf(UnauthorizedError)
  })
})
