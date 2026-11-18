import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { registerUser } from './api'

const FALLBACK = 'Could not create your account. Please try again.'

function mockResponse(status: number, body: unknown) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as unknown as Response
}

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
    await expect(registerUser('sam@example.com', 'password123'))
      .rejects.toThrow('An account with this email already exists.')

    globalThis.fetch = vi.fn().mockResolvedValue(
      mockResponse(400, { detail: 'Enter a valid email address.' }),
    )
    await expect(registerUser('sam', 'password123')).rejects.toThrow('Enter a valid email address.')
  })

  it('US-1-T-9 AC9 registerUser throws the fallback on network errors and other statuses', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(registerUser('sam@example.com', 'password123')).rejects.toThrow(FALLBACK)

    for (const status of [500, 422]) {
      globalThis.fetch = vi.fn().mockResolvedValue(mockResponse(status, { detail: 'server text' }))
      await expect(registerUser('sam@example.com', 'password123')).rejects.toThrow(FALLBACK)
    }
  })

  it('US-1-T-9 AC9 registerUser throws the fallback when a 201 body is not JSON', async () => {
    // e.g. a proxy answering 201 with an empty or HTML body
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => { throw new SyntaxError('Unexpected end of JSON input') },
    } as unknown as Response)

    await expect(registerUser('sam@example.com', 'password123')).rejects.toThrow(FALLBACK)
  })
})
