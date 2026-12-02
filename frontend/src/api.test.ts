import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  UnauthorizedError,
  createItem,
  createItemsBatch,
  deleteItem,
  fetchCurrentUser,
  fetchItems,
  googleSignIn,
  loginUser,
  markItemOpened,
  registerUser,
  updateItem,
} from './api'
import type { NewBatchItem } from '@/types/foodItem'

const FALLBACK = 'Could not create your account. Please try again.'

function mockResponse(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

describe('updateItem (US-4-T-1)', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.unstubAllEnvs()
  })

  it('US-4-T-1 AC4 sends an authenticated contract-shaped PATCH and returns the item', async () => {
    const updated = {
      id: 7, name: 'Yogurt', category: 'fridge', category_id: null, food_type: 'dairy', barcode: null,
      printed_expiration_date: null, opened_date: null, shelf_life_days: null,
      expiration_override_date: '2026-12-20', effective_expiration_date: '2026-12-20', status: 'fresh',
    }
    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(200, updated))
    const changes = { name: 'Yogurt', expiration_override_date: '2026-12-20' }

    await expect(updateItem(7, changes, { token: 'abc' })).resolves.toEqual(updated)
    expect(globalThis.fetch).toHaveBeenCalledWith('http://api.test/items/7', {
      signal: undefined,
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer abc' },
      body: JSON.stringify(changes),
    })
  })
})

describe('fetchCurrentUser (US-16-T-2)', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.unstubAllEnvs()
  })

  it('US-16-T-2 AC1 requests GET /me with the bearer token and returns the current user', async () => {
    const currentUser = { id: 7, email: 'sam@example.com', name: 'Sam' }
    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(200, currentUser))

    await expect(fetchCurrentUser({ token: 'abc' })).resolves.toEqual(currentUser)
    expect(globalThis.fetch).toHaveBeenCalledWith('http://api.test/me', {
      signal: undefined,
      headers: { Authorization: 'Bearer abc' },
    })
  })
})

describe('registerUser (US-1-T-9)', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.unstubAllEnvs()
  })

  it('US-1-T-9 AC8 registerUser throws the server detail on 400 and 409', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      mockResponse(409, { detail: 'An account with this email already exists.' }),
    )
    await expect(registerUser('sam@example.com', 'password123', ''))
      .rejects.toThrow('An account with this email already exists.')

    globalThis.fetch = vi.fn().mockResolvedValue(
      mockResponse(400, { detail: 'Enter a valid email address.' }),
    )
    await expect(registerUser('sam', 'password123', '')).rejects.toThrow('Enter a valid email address.')
  })

  it('US-1-T-9 AC9 registerUser throws the fallback on network errors and other statuses', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(registerUser('sam@example.com', 'password123', '')).rejects.toThrow(FALLBACK)

    for (const status of [500, 422]) {
      globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(status, { detail: 'server text' }))
      await expect(registerUser('sam@example.com', 'password123', '')).rejects.toThrow(FALLBACK)
    }
  })

  it('US-1-T-9 AC9 registerUser throws the fallback when a 201 body is not JSON', async () => {
    // e.g. a proxy answering 201 with an empty or HTML body
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => { throw new SyntaxError('Unexpected end of JSON input') },
    } as unknown as Response)

    await expect(registerUser('sam@example.com', 'password123', '')).rejects.toThrow(FALLBACK)
  })
})

describe('registerUser name (US-1-T-14)', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.unstubAllEnvs()
  })

  it('US-1-T-14 AC1 registerUser sends the name as typed with the email and password', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(201, { id: 1, email: 'sam@example.com' }))

    await registerUser('sam@example.com', 'password123', '  Sam  ')

    // The server trims the name and stores a blank one as null, so the app sends it untouched.
    expect(globalThis.fetch).toHaveBeenCalledWith('http://api.test/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'sam@example.com', password: 'password123', name: '  Sam  ' }),
    })
  })
})

describe('loginUser (US-1-T-10)', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.unstubAllEnvs()
  })

  it('US-1-T-10 AC1 loginUser posts the email and password and returns the token', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      mockResponse(200, { access_token: 'abc', token_type: 'bearer' }),
    )

    await expect(loginUser('sam@example.com', 'password123')).resolves.toBe('abc')
    expect(globalThis.fetch).toHaveBeenCalledWith('http://api.test/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'sam@example.com', password: 'password123' }),
    })
  })

  it('US-1-T-10 AC7 loginUser throws the server detail on 401', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      mockResponse(401, { detail: 'Incorrect email or password.' }),
    )

    await expect(loginUser('sam@example.com', 'wrong-password')).rejects.toThrow('Incorrect email or password.')
  })

  it('US-1-T-10 AC8 loginUser throws the fallback on network errors and other statuses', async () => {
    const LOGIN_FALLBACK = 'Could not sign in. Please try again.'

    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(loginUser('sam@example.com', 'password123')).rejects.toThrow(LOGIN_FALLBACK)

    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(500, { detail: 'Internal Server Error' }))
    await expect(loginUser('sam@example.com', 'password123')).rejects.toThrow(LOGIN_FALLBACK)

    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(200, {}))
    await expect(loginUser('sam@example.com', 'password123')).rejects.toThrow(LOGIN_FALLBACK)

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => { throw new SyntaxError('Unexpected token') },
    } as unknown as Response)
    await expect(loginUser('sam@example.com', 'password123')).rejects.toThrow(LOGIN_FALLBACK)
  })
})

describe('createItemsBatch (US-7-T-2)', () => {
  const originalFetch = globalThis.fetch
  const yogurt: NewBatchItem = {
    name: 'Greek Yogurt', category: 'fridge', food_type: 'dairy', barcode: '111',
    printed_expiration_date: '2026-12-01', opened_date: null, shelf_life_days: null, quantity: 2,
  }
  const created = {
    id: 7, name: 'Greek Yogurt', category: 'fridge', food_type: 'dairy', barcode: '111',
    printed_expiration_date: '2026-12-01', opened_date: null, shelf_life_days: null,
    effective_expiration_date: '2026-12-01', status: 'fresh',
  }

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.unstubAllEnvs()
  })

  it('US-7-T-2 AC4 createItemsBatch posts the items with the token and returns the created items', async () => {
    const fetchMock = vi.fn().mockResolvedValue(mockResponse(201, [created, { ...created, id: 8 }]))
    globalThis.fetch = fetchMock
    const result = await createItemsBatch([yogurt], { token: 'abc' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('http://api.test/items/batch')
    expect(options.method).toBe('POST')
    expect(options.headers).toEqual({ 'Content-Type': 'application/json', Authorization: 'Bearer abc' })
    expect(JSON.parse(options.body)).toEqual([yogurt])
    expect(result.map((item) => item.id)).toEqual([7, 8])
  })

  it('US-7-T-2 AC6 createItemsBatch explains a 401 and other failures', async () => {
    const FAILED = 'Could not save your food. Please try again.'
    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(401, { detail: 'Not authenticated' }))
    await expect(createItemsBatch([yogurt], { token: 'old' })).rejects.toThrow('Please sign in again to save your food.')

    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(500, {}))
    await expect(createItemsBatch([yogurt])).rejects.toThrow(FAILED)

    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(createItemsBatch([yogurt])).rejects.toThrow(FAILED)

    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(201, { id: 1 }))
    await expect(createItemsBatch([yogurt])).rejects.toThrow(FAILED)

    // A 2xx reply whose body is not JSON (an HTML error page, an empty body).
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true, status: 201, json: async () => { throw new SyntaxError('Unexpected token <') },
    })
    await expect(createItemsBatch([yogurt])).rejects.toThrow(FAILED)

    vi.stubEnv('VITE_API_URL', '')
    await expect(createItemsBatch([yogurt])).rejects.toThrow(FAILED)
  })
})

describe('401 handling (US-1-T-11)', () => {
  const originalFetch = globalThis.fetch
  const milk = {
    name: 'Milk', category: 'fridge' as const, food_type: null, barcode: null,
    printed_expiration_date: null, opened_date: null, shelf_life_days: null,
  }

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(401, { detail: 'Not authenticated' }))
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.unstubAllEnvs()
  })

  it('US-1-T-11 AC8 fetchItems throws UnauthorizedError on 401', async () => {
    await expect(fetchItems({ token: 'old' })).rejects.toBeInstanceOf(UnauthorizedError)
  })

  it('US-1-T-11 AC9 inventory calls throw UnauthorizedError on 401', async () => {
    await expect(createItem(milk, { token: 'old' })).rejects.toBeInstanceOf(UnauthorizedError)
    await expect(createItemsBatch([{ ...milk, quantity: 1 }], { token: 'old' })).rejects.toBeInstanceOf(UnauthorizedError)
    await expect(markItemOpened(1, { token: 'old' })).rejects.toBeInstanceOf(UnauthorizedError)
    await expect(deleteItem(1, { token: 'old' })).rejects.toBeInstanceOf(UnauthorizedError)
  })

  it('US-1-T-11 AC9 other failures are not UnauthorizedError', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(500, {}))
    await expect(fetchItems()).rejects.not.toBeInstanceOf(UnauthorizedError)
    await expect(deleteItem(1)).rejects.not.toBeInstanceOf(UnauthorizedError)
  })
})

describe('category validation (US-15-T-1)', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.unstubAllEnvs()
  })

  it('US-15-T-1 AC6 rejects responses with unknown storage category', async () => {
    const unknownCategoryItem = {
      id: 1,
      name: 'Soup',
      category: 'unknown',
      printed_expiration_date: null,
      opened_date: null,
      shelf_life_days: null,
      effective_expiration_date: null,
      status: 'unknown',
    }
    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(201, unknownCategoryItem))
    await expect(
      createItem({
        name: 'Soup',
        category: 'fridge',
        food_type: null,
        barcode: null,
        printed_expiration_date: null,
        opened_date: null,
        shelf_life_days: null,
      }),
    ).rejects.toThrow('The inventory service returned an unexpected response.')

    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(200, unknownCategoryItem))
    await expect(markItemOpened(1)).rejects.toThrow('The inventory service returned an unexpected response.')
  })
})

describe('custom categories API (US-15-T-2)', () => {
  const originalFetch = globalThis.fetch

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.unstubAllEnvs()
  })

  it('US-15-T-2 AC7 fetchCategories, createCategory, and deleteCategory send Bearer token and handle 401', async () => {
    const api = await import('./api')
    const cat = { id: 4, name: 'Crisper', parent: 'fridge' }

    const fetchMock = vi.fn()
      .mockResolvedValueOnce(mockResponse(200, [cat]))
      .mockResolvedValueOnce(mockResponse(201, cat))
      .mockResolvedValueOnce({ ok: true, status: 204, json: async () => null } as unknown as Response)
    globalThis.fetch = fetchMock

    await expect(api.fetchCategories({ token: 'tok' })).resolves.toEqual([cat])
    await expect(api.createCategory('Crisper', 'fridge', { token: 'tok' })).resolves.toEqual(cat)
    await expect(api.deleteCategory(4, { token: 'tok' })).resolves.toBeUndefined()

    expect(fetchMock.mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer tok' })
    expect(fetchMock.mock.calls[1][1]?.headers).toEqual({ 'Content-Type': 'application/json', Authorization: 'Bearer tok' })
    expect(fetchMock.mock.calls[2][1]?.headers).toEqual({ Authorization: 'Bearer tok' })

    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(401, { detail: 'Not authenticated' }))
    await expect(api.fetchCategories({ token: 'bad' })).rejects.toBeInstanceOf(UnauthorizedError)
    await expect(api.createCategory('Crisper', 'fridge', { token: 'bad' })).rejects.toBeInstanceOf(UnauthorizedError)
    await expect(api.deleteCategory(4, { token: 'bad' })).rejects.toBeInstanceOf(UnauthorizedError)
  })
})

describe('googleSignIn (US-1-T-15)', () => {
  const originalFetch = globalThis.fetch
  const GOOGLE_FALLBACK = 'Could not sign in with Google. Please try again.'

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
  })

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.unstubAllEnvs()
  })

  it('US-1-T-15 AC7 googleSignIn sends the credential and returns the token', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(200, { access_token: 'g-token', token_type: 'bearer' }))

    await expect(googleSignIn('cred')).resolves.toBe('g-token')
    expect(globalThis.fetch).toHaveBeenCalledWith('http://api.test/auth/google', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ credential: 'cred' }),
    })
  })

  it('US-1-T-15 AC7 googleSignIn throws the fallback on a network error, a refusal, or a bad body', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(googleSignIn('cred')).rejects.toThrow(GOOGLE_FALLBACK)

    for (const [status, body] of [[401, { detail: 'Could not verify Google sign-in.' }], [500, null], [200, { token_type: 'bearer' }]] as const) {
      globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(status, body))
      await expect(googleSignIn('cred')).rejects.toThrow(GOOGLE_FALLBACK)
    }
  })
})
