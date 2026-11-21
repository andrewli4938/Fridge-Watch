import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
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
    fireEvent.click(screen.getByRole('button', { name: 'Enter manually' }))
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

describe('food entry navigation', () => {
  const savedItem = {
    id: 10, name: 'Existing milk', category: 'fridge', food_type: 'dairy', barcode: null,
    printed_expiration_date: null, opened_date: null, shelf_life_days: null,
    effective_expiration_date: '2026-12-01', status: 'fresh',
  }
  const fetchMock = vi.fn<typeof fetch>()

  function reply(body: unknown, status = 200) {
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
  }

  async function openInventory() {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockResolvedValueOnce(reply({ access_token: 'abc', token_type: 'bearer' }))
    fetchMock.mockResolvedValueOnce(reply([savedItem]))
    vi.resetModules()
    const { App } = await import('@/App')
    render(<App />)
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'demo@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    await screen.findByRole('button', { name: 'Existing milk' })
    fireEvent.click(screen.getByRole('button', { name: 'Add food' }))
  }

  function enterManually() {
    fireEvent.click(screen.getByRole('button', { name: 'Enter manually' }))
  }

  function submitFood() {
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add food' }))
  }

  afterEach(() => {
    cleanup()
    fetchMock.mockReset()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('US-9-T-7 AC1 offers both entry methods and cancels without creating food', async () => {
    await openInventory()
    expect(screen.getByRole('button', { name: 'Enter manually' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Scan barcode' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Scan Products' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('US-9-T-7 AC2 opens manual entry with Unknown storage and cancels without saving', async () => {
    await openInventory()
    enterManually()
    const storage = screen.getByLabelText('Storage location')
    expect(storage).toHaveValue('unknown')
    expect(within(storage).getAllByRole('option').map((option) => option.textContent)).toEqual(['Unknown', 'Fridge', 'Freezer'])
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it.each(['dairy', ''] as const)('US-9-T-7 AC3 AC4 submits food type "%s" and displays the backend date without losing inventory', async (foodType) => {
    await openInventory()
    enterManually()
    const selector = screen.getByLabelText('Food type (optional)')
    expect(within(selector).getAllByRole('option').map((option) => (option as HTMLOptionElement).value)).toEqual([
      '', 'dairy', 'eggs', 'meat', 'seafood', 'produce', 'leftovers', 'bread', 'drinks', 'other',
    ])
    fireEvent.change(selector, { target: { value: foodType } })
    fireEvent.change(screen.getByLabelText('Food name'), { target: { value: '  Yogurt  ' } })
    fireEvent.change(screen.getByLabelText('Storage location'), { target: { value: 'freezer' } })
    fireEvent.change(screen.getByLabelText('Expiration date (optional)'), { target: { value: '2027-01-01' } })
    const effectiveDate = foodType ? '2026-12-02' : null
    fetchMock.mockResolvedValueOnce(reply({ ...savedItem, id: 11, name: 'Yogurt', category: 'freezer', food_type: foodType || null, effective_expiration_date: effectiveDate, status: foodType ? 'expiring_soon' : 'unknown' }, 201))
    submitFood()
    const row = (await screen.findByRole('button', { name: 'Yogurt' })).closest('tr')!
    expect(within(row).getByText(foodType ? 'Dec 2, 2026' : 'No date')).toBeVisible()
    expect(within(row).getByText(foodType ? 'Expiring soon' : 'Unknown')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Existing milk' })).toBeVisible()
    expect(fetchMock).toHaveBeenLastCalledWith('http://api.test/items', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ name: 'Yogurt', category: 'freezer', food_type: foodType || null, barcode: null, printed_expiration_date: '2027-01-01', opened_date: null, shelf_life_days: null }),
    }))
  })

  it.each(['', '   '])('US-9-T-7 AC3 rejects an empty name "%s"', async (name) => {
    await openInventory()
    enterManually()
    fireEvent.change(screen.getByLabelText('Food name'), { target: { value: name } })
    submitFood()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(screen.getByRole('dialog')).toBeVisible()
  })

  it.each([500, 401, 'network'] as const)('US-9-T-7 AC5 preserves input and retries after %s without duplicate pending submissions', async (failure) => {
    await openInventory()
    enterManually()
    fireEvent.change(screen.getByLabelText('Food name'), { target: { value: 'Yogurt' } })
    fireEvent.change(screen.getByLabelText('Food type (optional)'), { target: { value: 'dairy' } })
    if (failure === 'network') fetchMock.mockRejectedValueOnce(new TypeError('Network unavailable'))
    else fetchMock.mockResolvedValueOnce(reply({}, failure))
    submitFood()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(failure === 401 ? /sign in again/i : /could not add|network unavailable/i)
    expect(screen.getByLabelText('Food name')).toHaveValue('Yogurt')
    expect(screen.getByLabelText('Food type (optional)')).toHaveValue('dairy')
    let finish!: (response: Response) => void
    fetchMock.mockReturnValueOnce(new Promise((resolve) => { finish = resolve }))
    submitFood()
    const pendingButton = screen.getByRole('button', { name: 'Adding…' })
    expect(pendingButton).toBeDisabled()
    fireEvent.click(pendingButton)
    expect(fetchMock).toHaveBeenCalledTimes(4)
    await act(async () => { finish(reply({ ...savedItem, id: 11, name: 'Yogurt' }, 201)) })
    expect(await screen.findByRole('button', { name: 'Yogurt' })).toBeVisible()
  })

  it('US-9-T-7 AC6 opens the real scanner fallback and returns to inventory with a fresh session on reopening', async () => {
    await openInventory()
    fireEvent.click(screen.getByRole('button', { name: 'Scan barcode' }))
    expect(await screen.findByRole('heading', { name: 'Scan Products' })).toBeVisible()
    const fallback = within(screen.getByTestId('camera-feed'))
    expect(fallback.getByRole('textbox', { name: 'Enter barcode number' })).toBeVisible()
    fireEvent.change(fallback.getByRole('textbox', { name: 'Enter barcode number' }), { target: { value: '012345678901' } })
    fetchMock.mockResolvedValueOnce(reply({ barcode: '012345678901', name: 'Scanned milk', food_type: 'dairy' }))
    fireEvent.click(fallback.getByRole('button', { name: 'Submit barcode' }))
    await screen.findByText('Scanned milk')
    fireEvent.click(screen.getByRole('button', { name: 'Back to inventory' }))
    expect(screen.queryByRole('heading', { name: 'Scan Products' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Existing milk' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Add food' }))
    fireEvent.click(screen.getByRole('button', { name: 'Scan barcode' }))
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Scan Products' })).toBeVisible())
    expect(screen.queryByText('Scanned milk')).not.toBeInTheDocument()
    expect(within(screen.getByTestId('camera-feed')).getByRole('textbox', { name: 'Enter barcode number' })).toHaveValue('')
  })
})
