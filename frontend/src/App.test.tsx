import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

describe('App registration flow (US-1-T-9)', () => {
  const originalFetch = globalThis.fetch

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.unstubAllEnvs()
  })

  it('US-1-T-9 AC7 successful registration returns to login with notice and email', async () => {
    // App reads VITE_API_URL when the module loads, so set it before importing.
    vi.stubEnv('VITE_API_URL', 'http://api.test')
    vi.resetModules()
    const { App } = await import('@/App')

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: 1, email: 'sam@example.com' }),
    } as unknown as Response)

    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'Sam@Example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Account created. Sign in to continue.')).toBeInTheDocument()
    expect(globalThis.fetch).toHaveBeenCalledWith('http://api.test/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'Sam@Example.com', password: 'password123' }),
    })
    expect(screen.getByLabelText('Email')).toHaveValue('sam@example.com')
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })

  it('US-1-T-9 AC7 the notice and email do not come back after sign-in and logout', async () => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
    vi.resetModules()
    const { App } = await import('@/App')

    // Register answers 201, login answers a token, and the inventory load answers an empty list.
    globalThis.fetch = vi.fn().mockImplementation(async (url: string) => (
      url.endsWith('/auth/register')
        ? { ok: true, status: 201, json: async () => ({ id: 1, email: 'sam@example.com' }) }
        : url.endsWith('/auth/login')
          ? { ok: true, status: 200, json: async () => ({ access_token: 'abc', token_type: 'bearer' }) }
          : { ok: true, status: 200, json: async () => [] }
    ) as unknown as Response)

    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'sam@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    await screen.findByText('Account created. Sign in to continue.')

    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    fireEvent.click(await screen.findByRole('button', { name: /log out/i }))

    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    expect(screen.queryByText('Account created. Sign in to continue.')).not.toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveValue('')
  })
})

describe('App sign-in (US-1-T-10)', () => {
  const originalFetch = globalThis.fetch

  afterEach(() => {
    globalThis.fetch = originalFetch
    vi.unstubAllEnvs()
  })

  // App reads VITE_API_URL when the module loads, so set it before importing.
  async function renderApp() {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
    vi.resetModules()
    const { App } = await import('@/App')
    render(<App />)
  }

  // Answers by URL: login gives the next token in `tokens`, /items answers an empty list or the new item.
  function mockServer(tokens: string[]) {
    const fetchMock = vi.fn().mockImplementation(async (url: string, init?: RequestInit) => {
      if (url.endsWith('/auth/login')) {
        return { ok: true, status: 200, json: async () => ({ access_token: tokens.shift(), token_type: 'bearer' }) }
      }
      if (init?.method === 'POST') {
        return {
          ok: true,
          status: 201,
          json: async () => ({
            id: 1, name: 'Milk', category: 'fridge', status: 'unknown', printed_expiration_date: null,
            opened_date: null, shelf_life_days: null, effective_expiration_date: null,
          }),
        }
      }
      return { ok: true, status: 200, json: async () => [] }
    })
    globalThis.fetch = fetchMock as unknown as typeof fetch
    return fetchMock
  }

  function signIn(email = 'sam@example.com', password = 'password123') {
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  }

  function itemsCalls(fetchMock: ReturnType<typeof vi.fn>) {
    return fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/items'))
  }

  it('US-1-T-10 AC6 signing in with the right details shows the inventory', async () => {
    const fetchMock = mockServer(['abc'])
    await renderApp()

    signIn()

    expect(await screen.findByRole('button', { name: /log out/i })).toBeInTheDocument()
    // The server checked the details; the page did not just let anyone in.
    expect(fetchMock).toHaveBeenCalledWith('http://api.test/auth/login', expect.objectContaining({ method: 'POST' }))
  })

  it('US-1-T-10 AC9 item requests send the token', async () => {
    const fetchMock = mockServer(['abc'])
    await renderApp()

    signIn()
    await screen.findByRole('button', { name: /log out/i })
    fireEvent.click(screen.getByRole('button', { name: 'Add food' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('Food name'), { target: { value: 'Milk' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add food' }))
    expect(await screen.findByText('Milk')).toBeInTheDocument()

    const [loadCall, addCall] = itemsCalls(fetchMock)
    expect(loadCall[1].headers).toEqual({ Authorization: 'Bearer abc' })
    expect(addCall[1].method).toBe('POST')
    expect(addCall[1].headers).toMatchObject({ Authorization: 'Bearer abc' })
  })

  it('US-1-T-10 AC10 logging out drops the token', async () => {
    const fetchMock = mockServer(['abc', 'def'])
    await renderApp()

    signIn()
    fireEvent.click(await screen.findByRole('button', { name: /log out/i }))
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    signIn()
    await screen.findByRole('button', { name: /log out/i })

    const calls = itemsCalls(fetchMock)
    expect(calls[calls.length - 1][1].headers).toEqual({ Authorization: 'Bearer def' })
  })

  it('US-1-T-10 AC7 a refused sign-in shows the message and keeps the email', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ detail: 'Incorrect email or password.' }),
    } as unknown as Response)
    await renderApp()

    signIn('sam@example.com', 'wrong-password')

    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.')
    expect(screen.getByLabelText('Email')).toHaveValue('sam@example.com')
    expect(screen.queryByRole('button', { name: /log out/i })).not.toBeInTheDocument()
  })

  it('US-1-T-10 AC8 an unreachable server shows the fallback', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    await renderApp()

    signIn()

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not sign in. Please try again.')
    expect(screen.queryByRole('button', { name: /log out/i })).not.toBeInTheDocument()
  })
})
