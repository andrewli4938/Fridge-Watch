import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { App } from '@/App'
import * as api from '@/api'
import type { FoodItem } from '@/types/foodItem'

interface ScannerStubProps {
  onReview?: (rows: import('@/pages/ScannerPage').HandoffRow[]) => void
  token?: string
  signal?: AbortSignal
  onUnauthorized?: () => void
}
// The last props App gave the scanner, so tests can check the token and trigger a refused lookup.
const scannerProps = vi.hoisted(() => ({ current: {} as ScannerStubProps, useReal: false }))

// Most tests stub the scanner; food-entry tests use the real manual-barcode fallback.
vi.mock('@/pages/ScannerPage', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/pages/ScannerPage')>()
  return {
    ScannerPage: (props: ScannerStubProps) => {
      if (scannerProps.useReal) return <actual.ScannerPage {...props} />
      scannerProps.current = props
      return (
        <button
          type="button"
          onClick={() => props.onReview?.([{ barcode: '123', name: 'Yogurt', category: 'fridge', food_type: 'dairy' }])}
        >
          Review
        </button>
      )
    },
  }
})

const milk: FoodItem = {
  id: 1, name: 'Milk', category: 'fridge', printed_expiration_date: '2026-12-01',
  opened_date: null, shelf_life_days: 3, effective_expiration_date: '2026-12-01', status: 'fresh',
}
const soup: FoodItem = { ...milk, id: 2, name: 'Soup', category: 'fridge' }
const peas: FoodItem = { ...milk, id: 3, name: 'Peas', category: 'freezer' }
const opened: FoodItem = {
  ...milk, opened_date: '2026-11-18', effective_expiration_date: '2026-11-21', status: 'expiring_soon',
}
const fetchMock = vi.fn<typeof fetch>()
function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}
function deferredResponse() {
  let resolve!: (value: Response) => void
  const promise = new Promise<Response>((done) => { resolve = done })
  return { promise, resolve }
}
async function signIn() {
  if (!screen.queryByLabelText('Email')) {
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  }
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'demo@example.com' } })
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo' } })
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  await screen.findByRole('heading', { name: /^Welcome back/ })
}
// Log out now sits inside the top-bar Account menu (US-1-T-14). `hidden` reaches it while a dialog is open.
async function logOut({ hidden = false } = {}) {
  fireEvent.click(screen.getByRole('button', { name: 'Account', hidden }))
  fireEvent.click(await screen.findByRole('menuitem', { name: 'Log out', hidden }))
}
async function loadInventory() {
  fetchMock.mockResolvedValueOnce(reply({ access_token: 'abc', token_type: 'bearer' }))
  fetchMock.mockResolvedValueOnce(reply([milk, soup, peas]))
  fetchMock.mockResolvedValueOnce(reply({ id: 1, email: 'demo@example.com', name: null }))
  fetchMock.mockResolvedValueOnce(reply([]))
  render(<App />)
  await signIn()
  await screen.findByRole('button', { name: 'Milk' })
}
function openScanner() {
  fireEvent.click(screen.getByRole('button', { name: 'Add food' }))
  fireEvent.click(screen.getByRole('button', { name: 'Scan barcode' }))
}
function foodRow(name: string) {
  return screen.getByRole('button', { name }).closest('tr')!
}
function openButton(name = 'Milk') {
  return within(foodRow(name)).getByRole('button', { name: /Mark as opened/ })
}
function editButton(name = 'Milk') {
  return within(foodRow(name)).getByRole('button', { name: 'Edit' })
}

describe('inventory opened actions', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
  })
  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    vi.useRealTimers()
  })

  it('US-8-T-3 AC1 offers opened actions only in Fridge and Unknown and preserves deletion', async () => {
    await loadInventory()
    expect(openButton()).toBeEnabled()
    expect(openButton('Soup')).toBeEnabled()
    expect(within(foodRow('Peas')).queryByRole('button', { name: /Mark as opened/ })).not.toBeInTheDocument()
    for (const name of ['Milk', 'Soup', 'Peas']) {
      expect(within(foodRow(name)).getByRole('button', { name: 'Delete' })).toBeEnabled()
    }
    fireEvent.click(screen.getByRole('button', { name: 'Toggle Fridge category' }))
    expect(screen.queryByRole('button', { name: 'Milk' })).not.toBeInTheDocument()
  })

  it('US-4-T-1 AC1 saves an edit and replaces the displayed inventory item', async () => {
    await loadInventory()
    fireEvent.click(editButton())
    const dialog = screen.getByRole('dialog', { name: 'Edit food' })
    fireEvent.change(within(dialog).getByLabelText('Food name'), { target: { value: 'Vanilla milk' } })
    fireEvent.change(within(dialog).getByLabelText('Manual expiration date (optional)'), {
      target: { value: '2026-12-20' },
    })
    fetchMock.mockResolvedValueOnce(reply({
      ...milk,
      name: 'Vanilla milk',
      expiration_override_date: '2026-12-20',
      effective_expiration_date: '2026-12-20',
    }))

    fireEvent.click(within(dialog).getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('button', { name: 'Vanilla milk' })).toBeVisible()
    expect(screen.queryByRole('dialog', { name: 'Edit food' })).not.toBeInTheDocument()
    expect(within(foodRow('Vanilla milk')).getByText('Dec 20, 2026')).toBeVisible()
  })

  it('US-8-T-3 AC2 sends the local calendar date with no calculated fields or shelf-life changes', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 10, 18, 23, 30))
    await loadInventory()
    fetchMock.mockResolvedValueOnce(reply(opened))
    fireEvent.click(openButton())
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(5))
    const [url, options] = fetchMock.mock.calls[4]
    expect(url).toBe('http://localhost:8000/items/1')
    expect(options?.method).toBe('PATCH')
    expect(options?.headers).toMatchObject({ 'Content-Type': 'application/json', Authorization: 'Bearer abc' })
    expect(JSON.parse(options?.body as string)).toEqual({ opened_date: '2026-11-18' })
    await waitFor(() => expect(openButton()).toBeEnabled())
  })

  it('US-8-T-3 AC2 forwards a supplied bearer token and handles a year boundary', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 31, 23, 30))
    fetchMock.mockResolvedValueOnce(reply(opened))
    await api.markItemOpened(1, { token: 'test-session-token' })
    const [, options] = fetchMock.mock.calls[0]
    expect(options?.headers).toMatchObject({ Authorization: 'Bearer test-session-token' })
    expect(JSON.parse(options?.body as string)).toEqual({ opened_date: '2026-12-31' })
  })

  it('US-8-T-3 AC3 updates only the selected item and recomputes dashboard warnings', async () => {
    await loadInventory()
    fetchMock.mockResolvedValueOnce(reply(opened))
    fireEvent.click(openButton())
    await waitFor(() => expect(within(foodRow('Milk')).getByText('Expiring soon')).toBeVisible())
    expect(within(foodRow('Milk')).getByText('Nov 21, 2026')).toBeVisible()
    expect(within(foodRow('Soup')).getByText('Dec 1, 2026')).toBeVisible()
    expect(within(foodRow('Peas')).getByText('Fresh')).toBeVisible()
    expect(screen.getByText('1 item expiring soon')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Milk' }))
    expect(screen.getByText('Nov 18, 2026')).toBeVisible()
  })

  it('US-8-T-3 AC3 a late PATCH never restores a deleted item', async () => {
    await loadInventory()
    const pending = deferredResponse()
    fetchMock.mockReturnValueOnce(pending.promise)
    fireEvent.click(openButton())
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    fireEvent.click(within(foodRow('Milk')).getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Milk' })).not.toBeInTheDocument())
    await act(async () => { pending.resolve(reply(opened)) })
    expect(screen.queryByRole('button', { name: 'Milk' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Soup' })).toBeVisible()
  })

  it('US-8-T-3 AC3 a late PATCH preserves an item added while it was pending', async () => {
    await loadInventory()
    const pending = deferredResponse()
    fetchMock.mockReturnValueOnce(pending.promise)
    fireEvent.click(openButton())
    fireEvent.click(screen.getByRole('button', { name: 'Add food' }))
    fireEvent.click(screen.getByRole('button', { name: 'Enter manually' }))
    fireEvent.change(screen.getByLabelText('Food name'), { target: { value: 'Bread' } })
    fetchMock.mockResolvedValueOnce(reply({ ...soup, id: 4, name: 'Bread' }, 201))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Add food' }))
    await screen.findByRole('button', { name: 'Bread' })
    await act(async () => { pending.resolve(reply(opened)) })
    expect(screen.getByRole('button', { name: 'Bread' })).toBeVisible()
    expect(within(foodRow('Milk')).getByText('Nov 21, 2026')).toBeVisible()
  })

  it('US-8-T-3 AC4 prevents duplicate PATCH submissions while pending', async () => {
    await loadInventory()
    const pending = deferredResponse()
    fetchMock.mockReturnValueOnce(pending.promise)
    const button = openButton()
    fireEvent.click(button)
    expect(button).toBeDisabled()
    fireEvent.click(button)
    expect(fetchMock).toHaveBeenCalledTimes(5)
    await act(async () => { pending.resolve(reply(opened)) })
    expect(openButton()).toBeEnabled()
  })

  // A 401 no longer shows an error here: it returns to login (US-1-T-11 AC9, specs/009-user-scoped-items FR-010).
  it.each(['http', 'network'] as const)('US-8-T-3 AC5 preserves data and supports retry after %s failure', async (failure) => {
    await loadInventory()
    if (failure === 'network') fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    else fetchMock.mockResolvedValueOnce(reply({}, 500))
    fireEvent.click(openButton())
    const error = await screen.findByRole('alert')
    expect(error).toHaveTextContent(/could not mark/i)
    expect(within(foodRow('Milk')).getByText('Fresh')).toBeVisible()
    expect(within(foodRow('Milk')).getByText('Dec 1, 2026')).toBeVisible()
    fetchMock.mockResolvedValueOnce(reply(opened))
    fireEvent.click(openButton())
    await waitFor(() => expect(within(foodRow('Milk')).getByText('Nov 21, 2026')).toBeVisible())
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('US-8-T-3 AC6 displays No date and Unknown when PATCH returns a null effective date', async () => {
    await loadInventory()
    fetchMock.mockResolvedValueOnce(reply({ ...opened, effective_expiration_date: null, status: 'unknown' }))
    fireEvent.click(openButton())
    await waitFor(() => expect(within(foodRow('Milk')).getByText('No date')).toBeVisible())
    expect(within(foodRow('Milk')).getByText('Unknown')).toBeVisible()
  })

  it('US-8-T-3 AC7 explains unavailable opened actions in preview and makes no requests', async () => {
    vi.stubEnv('VITE_API_URL', '')
    render(<App />)
    await signIn()
    const buttons = screen.getAllByRole('button', { name: /Mark as opened/ })
    expect(buttons.length).toBeGreaterThan(0)
    for (const button of buttons) {
      expect(button).toBeDisabled()
      fireEvent.click(button)
    }
    expect(screen.getAllByText(/backend connection is required/i).length).toBeGreaterThan(0)
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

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
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'Sam@Example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Account created. Sign in to continue.')).toBeInTheDocument()
    expect(globalThis.fetch).toHaveBeenCalledWith('http://api.test/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      // Name was left empty (US-1-T-14), so it is sent as an empty string.
      body: JSON.stringify({ email: 'Sam@Example.com', password: 'password123', name: '' }),
    })
    expect(screen.getByLabelText('Email')).toHaveValue('sam@example.com')
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })

  it('US-1-T-14 AC4 creating an account with a name sends it and continues to sign-in', async () => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
    vi.resetModules()
    const { App } = await import('@/App')

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ id: 1, email: 'sam@example.com' }),
    } as unknown as Response)

    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    fireEvent.change(screen.getByLabelText('Name (optional)'), { target: { value: 'Sam' } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'sam@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Account created. Sign in to continue.')).toBeInTheDocument()
    expect(globalThis.fetch).toHaveBeenCalledWith('http://api.test/auth/register', expect.objectContaining({
      body: JSON.stringify({ email: 'sam@example.com', password: 'password123', name: 'Sam' }),
    }))
    expect(screen.getByLabelText('Email')).toHaveValue('sam@example.com')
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
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'sam@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    await screen.findByText('Account created. Sign in to continue.')

    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    await screen.findByRole('button', { name: 'Account' })
    await logOut()

    // Log out lands on the welcome page (US-1-T-14); open sign-in to check it starts clean.
    fireEvent.click(await screen.findByRole('button', { name: 'Sign in' }))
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
    if (!screen.queryByLabelText('Email')) {
      fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    }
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

    expect(await screen.findByRole('button', { name: 'Account' })).toBeInTheDocument()
    // The server checked the details; the page did not just let anyone in.
    expect(fetchMock).toHaveBeenCalledWith('http://api.test/auth/login', expect.objectContaining({ method: 'POST' }))
  })

  it('US-1-T-10 AC9 item requests send the token', async () => {
    const fetchMock = mockServer(['abc'])
    await renderApp()

    signIn()
    await screen.findByRole('button', { name: 'Account' })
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
    await screen.findByRole('button', { name: 'Account' })
    await logOut()
    expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument()
    signIn()
    await screen.findByRole('button', { name: 'Account' })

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
    expect(screen.queryByRole('button', { name: 'Account' })).not.toBeInTheDocument()
  })

  it('US-1-T-10 AC8 an unreachable server shows the fallback', async () => {
    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch'))
    await renderApp()

    signIn()

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not sign in. Please try again.')
    expect(screen.queryByRole('button', { name: 'Account' })).not.toBeInTheDocument()
  })
})

describe('scan and review navigation (US-7-T-1)', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('US-7-T-1 AC1 Scan barcode opens the scanner and Back to inventory returns', async () => {
    await loadInventory()
    openScanner()
    expect(screen.getByRole('button', { name: 'Review' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Welcome back!' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back to inventory' }))
    expect(screen.getByRole('heading', { name: 'Welcome back!' })).toBeVisible()
  })

  it('US-7-T-1 AC2 Review on the scanner opens the review screen with the scanned rows', async () => {
    await loadInventory()
    openScanner()
    fireEvent.click(screen.getByRole('button', { name: 'Review' }))
    expect(screen.getByRole('heading', { name: 'Review scanned food' })).toBeVisible()
    expect(screen.getByLabelText('Name for row 1')).toHaveValue('Yogurt')
  })

  it('US-7-T-1 AC10 leaving the review screen returns to the inventory without saving', async () => {
    await loadInventory()
    const callsBefore = fetchMock.mock.calls.length
    openScanner()
    fireEvent.click(screen.getByRole('button', { name: 'Review' }))
    fireEvent.click(screen.getByRole('button', { name: 'Back to inventory' }))
    expect(screen.getByRole('heading', { name: 'Welcome back!' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Milk' })).toBeVisible()
    expect(fetchMock.mock.calls.length).toBe(callsBefore)
  })

  it('US-7-T-1 AC1 removes Scan food from the header on inventory, scanner and review (#137)', async () => {
    await loadInventory()
    expect(screen.queryByRole('button', { name: 'Scan food' })).not.toBeInTheDocument()
    openScanner()
    expect(screen.queryByRole('button', { name: 'Scan food' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Review' }))
    expect(screen.queryByRole('button', { name: 'Scan food' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back to inventory' }))
    expect(screen.queryByRole('button', { name: 'Scan food' })).not.toBeInTheDocument()
  })

  it('renders an enlarged FridgeWatch title and logo icon in the header (#137)', async () => {
    await loadInventory()
    const title = screen.getByText('FridgeWatch')
    const header = title.closest('header')!
    const logo = header.querySelector('img[src="/logo.svg"]')
    expect(logo).toHaveClass('h-12')
    expect(title).toHaveClass('text-xl')
  })
})

describe('saving reviewed rows (US-7-T-2)', () => {
  const savedYogurt: FoodItem = {
    id: 10, name: 'Yogurt', category: 'fridge', printed_expiration_date: '2026-12-01', opened_date: null,
    shelf_life_days: null, effective_expiration_date: '2026-12-01', status: 'fresh',
  }

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  async function reviewOneRow() {
    await loadInventory()
    openScanner()
    fireEvent.click(screen.getByRole('button', { name: 'Review' }))
  }

  it('US-7-T-2 AC4 App sends the batch with the sign-in token', async () => {
    await reviewOneRow()
    fetchMock.mockResolvedValueOnce(reply([savedYogurt], 201))
    fireEvent.click(screen.getByRole('button', { name: 'Save all' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(5))
    const [url, options] = fetchMock.mock.calls[4]
    expect(url).toBe('http://localhost:8000/items/batch')
    expect(options?.headers).toMatchObject({ Authorization: 'Bearer abc' })
    expect(JSON.parse(options?.body as string)).toEqual([{
      name: 'Yogurt', category: 'fridge', food_type: 'dairy', barcode: '123',
      printed_expiration_date: null, opened_date: null, shelf_life_days: null, quantity: 1,
    }])
  })

  it('US-7-T-2 AC5 saving returns to the inventory with the new items and their dates', async () => {
    await reviewOneRow()
    fetchMock.mockResolvedValueOnce(reply([savedYogurt, { ...savedYogurt, id: 11 }], 201))
    fireEvent.click(screen.getByRole('button', { name: 'Save all' }))
    await screen.findByRole('heading', { name: 'Welcome back!' })
    expect(screen.getAllByRole('button', { name: 'Yogurt' })).toHaveLength(2)
    for (const name of ['Milk', 'Soup', 'Peas']) expect(screen.getByRole('button', { name })).toBeVisible()
    const yogurtRow = screen.getAllByRole('button', { name: 'Yogurt' })[0].closest('tr')!
    expect(within(yogurtRow).getByText('Dec 1, 2026')).toBeVisible()
  })
})

describe('App token checks (US-1-T-11)', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
    scannerProps.current = {}
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  function deleteButton(name = 'Milk') {
    return within(foodRow(name)).getByRole('button', { name: 'Delete' })
  }

  it('US-1-T-11 AC7 deleting an item sends the token', async () => {
    await loadInventory()
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))

    fireEvent.click(deleteButton())

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Milk' })).not.toBeInTheDocument())
    const [url, options] = fetchMock.mock.calls[4]
    expect(url).toBe('http://localhost:8000/items/1')
    expect(options?.method).toBe('DELETE')
    expect(options?.headers).toMatchObject({ Authorization: 'Bearer abc' })
  })

  it('US-1-T-11 AC7 the scanner is given the token for barcode lookups', async () => {
    await loadInventory()

    openScanner()

    expect(scannerProps.current.token).toBe('abc')
  })

  const refused = () => reply({ detail: 'Not authenticated' }, 401)

  function expectBackAtLogin() {
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Account' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Milk' })).not.toBeInTheDocument()
  }

  it('US-1-T-11 AC8 a 401 loading the inventory returns to login', async () => {
    fetchMock.mockResolvedValueOnce(reply({ access_token: 'abc', token_type: 'bearer' }))
    fetchMock.mockResolvedValueOnce(refused())
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'demo@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expectBackAtLogin()
  })

  const actions: Record<string, () => void> = {
    'add food': () => {
      fireEvent.click(screen.getByRole('button', { name: 'Add food' }))
      fireEvent.click(screen.getByRole('button', { name: 'Enter manually' }))
      const dialog = screen.getByRole('dialog')
      fireEvent.change(within(dialog).getByLabelText('Food name'), { target: { value: 'Eggs' } })
      fireEvent.click(within(dialog).getByRole('button', { name: 'Add food' }))
    },
    'mark opened': () => fireEvent.click(openButton()),
    delete: () => fireEvent.click(deleteButton()),
    // The scanner is stubbed here; ScannerPage.test.tsx checks that a refused lookup calls onUnauthorized.
    'barcode lookup': () => {
      openScanner()
      act(() => scannerProps.current.onUnauthorized?.())
    },
    'save reviewed rows': () => {
      openScanner()
      fireEvent.click(screen.getByRole('button', { name: 'Review' }))
      fireEvent.click(screen.getByRole('button', { name: 'Save all' }))
    },
  }

  it.each(Object.keys(actions))('US-1-T-11 AC9 a 401 on %s returns to login', async (action) => {
    await loadInventory()
    fetchMock.mockResolvedValueOnce(refused())

    actions[action]()

    expect(await screen.findByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expectBackAtLogin()
  })

  it('US-1-T-11 AC10 signing in after a 401 uses the new token', async () => {
    fetchMock.mockResolvedValueOnce(reply({ access_token: 'abc', token_type: 'bearer' }))
    fetchMock.mockResolvedValueOnce(refused())
    fetchMock.mockResolvedValueOnce(reply({ id: 1, email: 'demo@example.com', name: null }))
    fetchMock.mockResolvedValueOnce(reply({ access_token: 'def', token_type: 'bearer' }))
    fetchMock.mockResolvedValueOnce(reply([milk]))
    fetchMock.mockResolvedValueOnce(reply({ id: 1, email: 'demo@example.com', name: null }))
    fetchMock.mockResolvedValueOnce(reply([]))
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'demo@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByText('Please log in again.')).toBeVisible()
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'demo@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'demo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('button', { name: 'Milk' })).toBeVisible()
    const itemCalls = fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/items'))
    expect(itemCalls).toHaveLength(2)
    expect(itemCalls[1][1]?.headers).toEqual({ Authorization: 'Bearer def' })
  })

  it('US-1-T-11 AC10 a reply that arrives after logging out does not reach the next user', async () => {
    await loadInventory()
    const pending = deferredResponse()
    fetchMock.mockReturnValueOnce(pending.promise)
    actions['add food']()
    // The add-food dialog is still open and hides the page from the accessibility tree.
    await logOut({ hidden: true })
    fetchMock.mockResolvedValueOnce(reply({ access_token: 'def', token_type: 'bearer' }))
    fetchMock.mockResolvedValueOnce(reply([soup]))
    fetchMock.mockResolvedValueOnce(reply({ id: 1, email: 'demo@example.com', name: null }))
    fetchMock.mockResolvedValueOnce(reply([]))
    await signIn()
    await screen.findByRole('button', { name: 'Soup' })

    await act(async () => { pending.resolve(reply({ ...milk, id: 9, name: 'Eggs' }, 201)) })

    expect(fetchMock.mock.calls[4][1]?.signal?.aborted).toBe(true)
    expect(screen.queryByRole('button', { name: 'Eggs' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Account' })).toBeVisible()
  })

  it("US-1-T-11 AC10 logging out cancels the scanner's requests", async () => {
    await loadInventory()
    openScanner()
    const { signal } = scannerProps.current

    await logOut()

    expect(signal?.aborted).toBe(true)
  })
})

describe('App staying signed in (US-1-T-12)', () => {
  const SAVED = 'fridgewatch.accessToken'

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
  })
  afterEach(() => {
    cleanup()
    // Removes the storage-blocking spies even when a test fails before its last line.
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  // A page reload: throw away the rendered app and start a new one, which reads the browser's storage.
  function reload() {
    cleanup()
    render(<App />)
  }
  function itemCalls() {
    return fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/items'))
  }

  it('US-1-T-12 AC1 a reload after signing in shows the inventory with the saved token', async () => {
    await loadInventory()
    fetchMock.mockResolvedValueOnce(reply([milk]))
    fetchMock.mockResolvedValueOnce(reply({ id: 1, email: 'demo@example.com', name: null }))
    fetchMock.mockResolvedValueOnce(reply([]))

    reload()

    expect(await screen.findByRole('button', { name: 'Milk' })).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Sign in' })).not.toBeInTheDocument()
    expect(itemCalls().at(-1)?.[1]?.headers).toEqual({ Authorization: 'Bearer abc' })
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/auth/login'))).toHaveLength(1)
  })

  it('US-1-T-12 AC2 with nothing saved the app opens on the login page', () => {
    render(<App />)

    expect(screen.getByRole('button', { name: 'Sign in' })).toBeVisible()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('US-1-T-12 AC3 a saved token opens on the loading inventory, not the login page', () => {
    sessionStorage.setItem(SAVED, 'saved')
    fetchMock.mockReturnValueOnce(deferredResponse().promise)

    render(<App />)

    expect(screen.getByRole('heading', { name: 'Welcome back!' })).toBeVisible()
    expect(screen.getByText('Loading your food…')).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Sign in' })).not.toBeInTheDocument()
  })

  it('US-1-T-12 AC5 signing in replaces the saved token', async () => {
    sessionStorage.setItem(SAVED, 'old')
    fetchMock.mockResolvedValueOnce(reply({ detail: 'Not authenticated' }, 401))
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    fetchMock.mockResolvedValueOnce(reply({ access_token: 'def', token_type: 'bearer' }))
    fetchMock.mockResolvedValueOnce(reply([milk]))
    fetchMock.mockResolvedValueOnce(reply({ id: 1, email: 'demo@example.com', name: null }))
    fetchMock.mockResolvedValueOnce(reply([]))

    await signIn()

    expect(sessionStorage.getItem(SAVED)).toBe('def')
  })

  it('US-1-T-12 AC4 logging out forgets the token, so a reload shows the login page', async () => {
    await loadInventory()

    await logOut()

    expect(sessionStorage.getItem(SAVED)).toBeNull()
    const callsBefore = fetchMock.mock.calls.length
    reload()
    expect(screen.getByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expect(fetchMock.mock.calls.length).toBe(callsBefore)
  })

  it('US-1-T-12 AC6 a refused saved token opens on login and is forgotten', async () => {
    sessionStorage.setItem(SAVED, 'expired')
    fetchMock.mockResolvedValueOnce(reply({ detail: 'Not authenticated' }, 401))

    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expect(sessionStorage.getItem(SAVED)).toBeNull()
    const callsBefore = fetchMock.mock.calls.length
    reload()
    expect(screen.getByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expect(fetchMock.mock.calls.length).toBe(callsBefore)
  })

  it('US-1-T-12 AC7 a later 401 also forgets the saved token', async () => {
    await loadInventory()
    fetchMock.mockResolvedValueOnce(reply({ detail: 'Not authenticated' }, 401))

    fireEvent.click(screen.getByRole('button', { name: 'Add food' }))
    fireEvent.click(screen.getByRole('button', { name: 'Enter manually' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('Food name'), { target: { value: 'Eggs' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add food' }))

    expect(await screen.findByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expect(sessionStorage.getItem(SAVED)).toBeNull()
  })

  it('US-1-T-12 AC7 a refused old token does not wipe a newer one saved by another tab', async () => {
    await loadInventory()
    // Another tab signs in again and saves a newer token while this tab still holds 'abc'.
    sessionStorage.setItem(SAVED, 'newer')
    fetchMock.mockResolvedValueOnce(reply({ detail: 'Not authenticated' }, 401))

    fireEvent.click(within(foodRow('Milk')).getByRole('button', { name: 'Delete' }))

    expect(await screen.findByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expect(sessionStorage.getItem(SAVED)).toBe('newer')
  })

  it('US-1-T-12 AC8 an unreachable server keeps the saved token', async () => {
    sessionStorage.setItem(SAVED, 'saved')
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    render(<App />)

    const retry = await screen.findByRole('button', { name: 'Try again' })
    expect(sessionStorage.getItem(SAVED)).toBe('saved')
    fetchMock.mockResolvedValueOnce(reply([milk]))
    fetchMock.mockResolvedValueOnce(reply({ id: 1, email: 'demo@example.com', name: null }))
    fetchMock.mockResolvedValueOnce(reply([]))
    fireEvent.click(retry)

    expect(await screen.findByRole('button', { name: 'Milk' })).toBeVisible()
    expect(itemCalls().at(-1)?.[1]?.headers).toEqual({ Authorization: 'Bearer saved' })
  })

  it('US-1-T-12 AC10 preview mode saves no token', async () => {
    vi.stubEnv('VITE_API_URL', '')
    render(<App />)

    await signIn()

    expect(sessionStorage.getItem(SAVED)).toBeNull()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('US-1-T-12 AC9 sign-in still works when the browser blocks storage', async () => {
    const blocked = () => { throw new DOMException('blocked', 'SecurityError') }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)

    await loadInventory()

    expect(screen.getByRole('button', { name: 'Milk' })).toBeVisible()
  })
})

describe('App welcome navigation (US-16-T-1)', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('US-16-T-1 AC1 opens signed-out on welcome without requesting inventory', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('US-16-T-1 AC2 opens the existing sign-in and create-account screens', () => {
    const { unmount } = render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeVisible()

    unmount()
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeVisible()
  })

  it('US-16-T-1 AC3 skips welcome when a saved token opens the inventory', () => {
    sessionStorage.setItem('fridgewatch.accessToken', 'saved')
    fetchMock.mockReturnValueOnce(deferredResponse().promise)

    render(<App />)

    expect(screen.getByRole('heading', { name: 'Welcome back!' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('http://api.test/items', expect.objectContaining({
      headers: { Authorization: 'Bearer saved' },
    }))
  })
})

describe('App personalized inventory greeting (US-16-T-2)', () => {
  const SAVED = 'fridgewatch.accessToken'

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  function respondWithProfile(profile: unknown, profileStatus = 200) {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/items')) return reply([milk])
      if (url.endsWith('/me')) return reply(profile, profileStatus)
      if (url.endsWith('/categories')) return reply([])
      throw new Error(`Unexpected request: ${url}`)
    })
  }

  it('US-16-T-2 AC2 shows the saved user name in the inventory greeting', async () => {
    sessionStorage.setItem(SAVED, 'saved')
    respondWithProfile({ id: 7, email: 'sam@example.com', name: 'Sam' })

    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Welcome back, Sam' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Milk' })).toBeVisible()
    expect(fetchMock).toHaveBeenCalledWith('http://api.test/me', expect.objectContaining({
      headers: { Authorization: 'Bearer saved' },
    }))
  })

  it.each([
    ['a null name', { id: 8, email: 'noname@example.com', name: null }, 200],
    ['a profile server failure', { detail: 'Server unavailable' }, 500],
  ])('US-16-T-2 AC3 keeps the inventory usable with %s', async (_case, profile, status) => {
    sessionStorage.setItem(SAVED, 'saved')
    respondWithProfile(profile, status)

    render(<App />)

    expect(await screen.findByRole('button', { name: 'Milk' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Welcome back!' })).toBeVisible()
  })

  it('US-16-T-2 AC4 clears a refused saved session and returns to welcome', async () => {
    sessionStorage.setItem(SAVED, 'expired')
    respondWithProfile({ detail: 'Not authenticated' }, 401)

    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expect(sessionStorage.getItem(SAVED)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Account' })).not.toBeInTheDocument()
  })

  it('US-16-T-2 AC5 preserves signed-out welcome copy and shows the name only after sign-in', async () => {
    fetchMock.mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/auth/login')) return reply({ access_token: 'abc', token_type: 'bearer' })
      if (url.endsWith('/items')) return reply([milk])
      if (url.endsWith('/me')) return reply({ id: 7, email: 'sam@example.com', name: 'Sam' })
      if (url.endsWith('/categories')) return reply([])
      throw new Error(`Unexpected request: ${url}`)
    })
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expect(screen.getByText('Track what’s in your refrigerator and see what needs attention before it expires.')).toBeVisible()
    expect(fetchMock).not.toHaveBeenCalled()

    await signIn()

    expect(await screen.findByRole('heading', { name: 'Welcome back, Sam' })).toBeVisible()
  })
})

describe('App session handling (US-14-T-3)', () => {
  const SAVED = 'fridgewatch.accessToken'

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
  })

  afterEach(() => {
    cleanup()
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('US-14-T-3 AC4 reloading with a token in sessionStorage skips the welcome page and loads inventory', async () => {
    sessionStorage.setItem(SAVED, 'valid-session-token')
    fetchMock.mockResolvedValueOnce(reply([milk]))
    fetchMock.mockResolvedValueOnce(reply({ id: 1, email: 'demo@example.com', name: null }))
    fetchMock.mockResolvedValueOnce(reply([]))

    render(<App />)

    expect(await screen.findByRole('button', { name: 'Milk' })).toBeVisible()
    expect(screen.getByRole('heading', { name: 'Welcome back!' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Sign in' })).not.toBeInTheDocument()

    const itemCalls = fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/items'))
    expect(itemCalls.at(-1)?.[1]?.headers).toEqual({ Authorization: 'Bearer valid-session-token' })
  })

  it('US-14-T-3 AC5 opening the app without a token in sessionStorage lands on the welcome page with no inventory request', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Create account' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Welcome back!' })).not.toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('US-14-T-3 AC6 when an API call fails with a 401 response, App clears sessionStorage and returns to the welcome page', async () => {
    await loadInventory()
    expect(sessionStorage.getItem(SAVED)).toBe('abc')
    fetchMock.mockResolvedValueOnce(reply({ detail: 'Not authenticated' }, 401))

    fireEvent.click(screen.getByRole('button', { name: 'Add food' }))
    fireEvent.click(screen.getByRole('button', { name: 'Enter manually' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('Food name'), { target: { value: 'Eggs' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add food' }))

    expect(await screen.findByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Create account' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Welcome back!' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Account' })).not.toBeInTheDocument()
    expect(sessionStorage.getItem(SAVED)).toBeNull()
  })

  it('US-14-T-3 AC7 logging out via the Account menu clears sessionStorage and returns to the welcome page', async () => {
    await loadInventory()
    expect(sessionStorage.getItem(SAVED)).toBe('abc')

    await logOut()

    expect(await screen.findByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Welcome back!' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Account' })).not.toBeInTheDocument()
    expect(sessionStorage.getItem(SAVED)).toBeNull()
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
    scannerProps.useReal = true
    vi.stubEnv('VITE_API_URL', 'http://api.test')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockResolvedValueOnce(reply({ access_token: 'abc', token_type: 'bearer' }))
    fetchMock.mockResolvedValueOnce(reply([savedItem]))
    fetchMock.mockResolvedValueOnce(reply({ id: 1, email: 'demo@example.com', name: null }))
    fetchMock.mockResolvedValueOnce(reply([]))
    vi.resetModules()
    const { App } = await import('@/App')
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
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
    scannerProps.useReal = false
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
    expect(fetchMock).toHaveBeenCalledTimes(4)
  })

  it('US-9-T-7 AC2 opens manual entry with Fridge storage and cancels without saving', async () => {
    await openInventory()
    enterManually()
    const storage = screen.getByLabelText('Storage location')
    expect(storage).toHaveValue('fridge')
    expect(within(storage).getAllByRole('option').map((option) => option.textContent)).toEqual(['Fridge', 'Freezer'])
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(4)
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
    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(screen.getByRole('dialog')).toBeVisible()
  })

  it.each([500, 'network'] as const)('US-9-T-7 AC5 preserves input and retries after %s without duplicate pending submissions', async (failure) => {
    await openInventory()
    enterManually()
    fireEvent.change(screen.getByLabelText('Food name'), { target: { value: 'Yogurt' } })
    fireEvent.change(screen.getByLabelText('Food type (optional)'), { target: { value: 'dairy' } })
    if (failure === 'network') fetchMock.mockRejectedValueOnce(new TypeError('Network unavailable'))
    else fetchMock.mockResolvedValueOnce(reply({}, failure))
    submitFood()
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent(/could not add|network unavailable/i)
    expect(screen.getByLabelText('Food name')).toHaveValue('Yogurt')
    expect(screen.getByLabelText('Food type (optional)')).toHaveValue('dairy')
    let finish!: (response: Response) => void
    fetchMock.mockReturnValueOnce(new Promise((resolve) => { finish = resolve }))
    submitFood()
    const pendingButton = screen.getByRole('button', { name: 'Adding…' })
    expect(pendingButton).toBeDisabled()
    fireEvent.click(pendingButton)
    expect(fetchMock).toHaveBeenCalledTimes(6)
    await act(async () => { finish(reply({ ...savedItem, id: 11, name: 'Yogurt' }, 201)) })
    expect(await screen.findByRole('button', { name: 'Yogurt' })).toBeVisible()
  })

  it('US-9-T-7 AC5 a refused manual save clears the form and returns to login', async () => {
    await openInventory()
    enterManually()
    fireEvent.change(screen.getByLabelText('Food name'), { target: { value: 'Yogurt' } })
    fetchMock.mockResolvedValueOnce(reply({}, 401))
    submitFood()
    expect(await screen.findByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeVisible()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(sessionStorage.getItem('fridgewatch.accessToken')).toBeNull()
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

  it('US-9-T-7 AC6 Add food scanning uses the authenticated review and save flow', async () => {
    await openInventory()
    fireEvent.click(screen.getByRole('button', { name: 'Scan barcode' }))
    const fallback = within(await screen.findByTestId('camera-feed'))
    fireEvent.change(fallback.getByRole('textbox', { name: 'Enter barcode number' }), { target: { value: '012345678901' } })
    fetchMock.mockResolvedValueOnce(reply({ barcode: '012345678901', name: 'Scanned milk', food_type: 'dairy' }))
    fireEvent.click(fallback.getByRole('button', { name: 'Submit barcode' }))
    await screen.findByText('Scanned milk')
    expect(fetchMock.mock.calls[4][1]?.headers).toMatchObject({ Authorization: 'Bearer abc' })
    fireEvent.click(screen.getByRole('button', { name: /Review/ }))
    expect(screen.getByRole('heading', { name: 'Review scanned food' })).toBeVisible()
    expect(screen.getByLabelText('Name for row 1')).toHaveValue('Scanned milk')
    fetchMock.mockResolvedValueOnce(reply([{ ...savedItem, id: 11, name: 'Scanned milk' }], 201))
    fireEvent.click(screen.getByRole('button', { name: 'Save all' }))
    expect(await screen.findByRole('button', { name: 'Scanned milk' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Existing milk' })).toBeVisible()
    expect(fetchMock.mock.calls[5][0]).toBe('http://api.test/items/batch')
    expect(fetchMock.mock.calls[5][1]?.headers).toMatchObject({ Authorization: 'Bearer abc' })
  })

  it('US-15-T-1 AC4 renders only Fridge and Freezer sections while keeping Unknown status badge', async () => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockResolvedValueOnce(reply({ access_token: 'abc', token_type: 'bearer' }))
    fetchMock.mockResolvedValueOnce(reply([
      { ...savedItem, effective_expiration_date: null, status: 'unknown' },
      { ...savedItem, id: 2, name: 'Peas', category: 'freezer' },
    ]))
    fetchMock.mockResolvedValueOnce(reply({ id: 1, email: 'demo@example.com', name: null }))
    fetchMock.mockResolvedValueOnce(reply([]))
    vi.resetModules()
    const { App } = await import('@/App')
    render(<App />)
    if (!screen.queryByLabelText('Email')) {
      fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    }
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'demo@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    await screen.findByRole('button', { name: 'Existing milk' })

    expect(screen.getByRole('button', { name: 'Toggle Fridge category' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Toggle Freezer category' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Toggle Unknown category' })).not.toBeInTheDocument()
    const row = screen.getByRole('button', { name: 'Existing milk' }).closest('tr')!
    expect(within(row).getByText('No date')).toBeVisible()
    expect(within(row).getByText('Unknown')).toBeVisible()
  })

  it('US-15-T-1 AC5 manual AddFoodDialog defaults to fridge and omits Unknown', async () => {
    await openInventory()
    enterManually()
    const storage = screen.getByLabelText('Storage location') as HTMLSelectElement
    expect(storage).toHaveValue('fridge')
    expect(Array.from(storage.options).map((option) => option.value)).toEqual(['fridge', 'freezer'])
  })

  it('US-15-T-2 AC5 AC6 creates custom category, assigns item to it, hides Mark as opened for freezer parent, and moves item on delete', async () => {
    vi.stubEnv('VITE_API_URL', 'http://api.test')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockResolvedValueOnce(reply({ access_token: 'abc', token_type: 'bearer' }))
    fetchMock.mockResolvedValueOnce(reply([]))
    fetchMock.mockResolvedValueOnce(reply({ id: 1, email: 'demo@example.com', name: null }))
    fetchMock.mockResolvedValueOnce(reply([]))
    vi.resetModules()
    const { App } = await import('@/App')
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'demo@example.com' } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'password123' } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    fireEvent.click(await screen.findByRole('button', { name: 'New category' }))
    fireEvent.change(screen.getByLabelText('Category name'), { target: { value: 'Deep Freeze' } })
    fireEvent.change(screen.getByLabelText('Parent location'), { target: { value: 'freezer' } })
    fetchMock.mockResolvedValueOnce(reply({ id: 7, name: 'Deep Freeze', parent: 'freezer' }, 201))
    fireEvent.click(screen.getByRole('button', { name: 'Create category' }))

    expect(await screen.findByRole('heading', { name: 'Deep Freeze' })).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Add food' }))
    enterManually()
    const dialog = screen.getByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('Food name'), { target: { value: 'Gelato' } })
    fireEvent.change(within(dialog).getByLabelText('Storage location'), { target: { value: 'custom:7' } })
    fetchMock.mockResolvedValueOnce(reply({
      ...savedItem, id: 20, name: 'Gelato', category: 'freezer', category_id: 7,
    }, 201))
    submitFood()

    const gelatoBtn = await screen.findByRole('button', { name: 'Gelato' })
    expect(within(gelatoBtn.closest('tr')!).queryByRole('button', { name: /Mark as opened/ })).not.toBeInTheDocument()

    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete Deep Freeze category' }))

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Deep Freeze' })).not.toBeInTheDocument())
    expect(screen.getByRole('button', { name: 'Gelato' })).toBeVisible()
  })

})

describe('account screens (US-1-T-14)', () => {
  const welcomeHeading = () => screen.getByRole('heading', { name: 'Know what’s fresh. Use what you have.' })

  it('US-1-T-14 AC6 Back on sign-in and on create account returns to the welcome page', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back to welcome' }))
    expect(welcomeHeading()).toBeInTheDocument()
    expect(screen.queryByLabelText('Email')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByLabelText('Name (optional)')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back to welcome' }))
    expect(welcomeHeading()).toBeInTheDocument()
  })
})

describe('Account menu and Log out (US-1-T-14)', () => {
  const SAVED = 'fridgewatch.accessToken'
  const welcomeHeading = () => screen.getByRole('heading', { name: 'Know what’s fresh. Use what you have.' })
  const itemCalls = () => fetchMock.mock.calls.filter(([url]) => String(url).endsWith('/items'))

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
  })
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  function expectAccountNotLogOut() {
    expect(screen.getByRole('button', { name: 'Account' })).toBeVisible()
    expect(screen.queryByRole('button', { name: /log out/i })).not.toBeInTheDocument()
  }

  it('US-1-T-14 AC8 the Account menu replaces the Log out button on inventory, scanner and review', async () => {
    await loadInventory()
    expectAccountNotLogOut()

    openScanner()
    expectAccountNotLogOut()

    fireEvent.click(screen.getByRole('button', { name: 'Review' }))
    expect(screen.getByRole('heading', { name: 'Review scanned food' })).toBeVisible()
    expectAccountNotLogOut()
  })

  it('US-1-T-14 AC9 Log out shows the welcome page and a reload stays signed out', async () => {
    await loadInventory()

    await logOut()

    expect(welcomeHeading()).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Account' })).not.toBeInTheDocument()
    expect(sessionStorage.getItem(SAVED)).toBeNull()

    const itemCallsBefore = itemCalls().length
    cleanup()
    render(<App />)
    expect(welcomeHeading()).toBeVisible()
    expect(itemCalls()).toHaveLength(itemCallsBefore)
  })

  it('US-1-T-14 AC10 a refused token returns to the welcome page and clears the session', async () => {
    await loadInventory()
    fetchMock.mockResolvedValueOnce(reply({ detail: 'Not authenticated' }, 401))

    // Opening the scanner and going back reloads nothing, so trigger a request: add food.
    fireEvent.click(screen.getByRole('button', { name: 'Add food' }))
    fireEvent.click(screen.getByRole('button', { name: 'Enter manually' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.change(within(dialog).getByLabelText('Food name'), { target: { value: 'Eggs' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Add food' }))

    expect(await screen.findByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeVisible()
    expect(sessionStorage.getItem(SAVED)).toBeNull()
  })
})

describe('Add to Home Screen banner (#139)', () => {
  const iPhoneSafari = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'
  const originalUserAgent = navigator.userAgent

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: iPhoneSafari })
  })

  afterEach(() => {
    cleanup()
    Object.defineProperty(navigator, 'userAgent', { configurable: true, value: originalUserAgent })
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  it('shows the banner only on the signed-in inventory screen and hides it on auth, scanner, and review screens', async () => {
    fetchMock.mockResolvedValueOnce(reply({ access_token: 'abc', token_type: 'bearer' }))
    fetchMock.mockResolvedValueOnce(reply([milk]))
    fetchMock.mockResolvedValueOnce(reply({ id: 1, email: 'demo@example.com', name: null }))
    fetchMock.mockResolvedValueOnce(reply([]))
    render(<App />)

    // Hidden on Welcome, Sign in, and Create account
    expect(screen.queryByRole('note', { name: 'Add FridgeWatch to your Home Screen' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.queryByRole('note', { name: 'Add FridgeWatch to your Home Screen' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back to sign in' }))
    expect(screen.queryByRole('note', { name: 'Add FridgeWatch to your Home Screen' })).not.toBeInTheDocument()

    await signIn()
    await screen.findByRole('button', { name: 'Milk' })
    expect(screen.getByRole('note', { name: 'Add FridgeWatch to your Home Screen' })).toBeVisible()

    // Hidden on Scanner and Review
    openScanner()
    expect(screen.queryByRole('note', { name: 'Add FridgeWatch to your Home Screen' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Review' }))
    expect(screen.queryByRole('note', { name: 'Add FridgeWatch to your Home Screen' })).not.toBeInTheDocument()

    // Returns when going back to Inventory
    fireEvent.click(screen.getByRole('button', { name: 'Back to inventory' }))
    expect(screen.getByRole('note', { name: 'Add FridgeWatch to your Home Screen' })).toBeVisible()
  })

  it('keeps the banner dismissed after clicking the close button', async () => {
    await loadInventory()
    expect(screen.getByRole('note', { name: 'Add FridgeWatch to your Home Screen' })).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss home screen banner' }))
    expect(screen.queryByRole('note', { name: 'Add FridgeWatch to your Home Screen' })).not.toBeInTheDocument()

    openScanner()
    fireEvent.click(screen.getByRole('button', { name: 'Back to inventory' }))
    expect(screen.queryByRole('note', { name: 'Add FridgeWatch to your Home Screen' })).not.toBeInTheDocument()
  })
})

describe('Google sign-in (US-1-T-15)', () => {
  type TestWindow = Window & { google?: unknown }
  const googleId = { initialize: vi.fn(), renderButton: vi.fn() }

  beforeEach(() => {
    vi.stubEnv('VITE_API_URL', 'http://localhost:8000')
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'cid')
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
    googleId.initialize.mockReset()
    googleId.renderButton.mockReset()
    ;(window as TestWindow).google = { accounts: { id: googleId } }
  })
  afterEach(() => {
    cleanup()
    delete (window as TestWindow).google
    document.querySelectorAll('script[src*="accounts.google.com"]').forEach((script) => script.remove())
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })

  // What Google does when the person picks an account: call the callback App registered.
  async function chooseGoogleAccount(credential = 'cred') {
    const { callback } = googleId.initialize.mock.calls.at(-1)![0]
    await act(async () => { callback({ credential }) })
  }

  it('US-1-T-15 AC9 continuing with Google on sign-in opens the inventory with the saved token', async () => {
    fetchMock.mockResolvedValueOnce(reply({ access_token: 'g-token', token_type: 'bearer' }))
    fetchMock.mockResolvedValueOnce(reply([milk]))
    fetchMock.mockResolvedValueOnce(reply({ id: 1, email: 'sam@gmail.com', name: 'Sam' }))
    fetchMock.mockResolvedValueOnce(reply([]))
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    await chooseGoogleAccount()

    expect(await screen.findByRole('heading', { name: /^Welcome back/ })).toBeVisible()
    expect(fetchMock.mock.calls[0][0]).toBe('http://localhost:8000/auth/google')
    expect(fetchMock.mock.calls[0][1]?.body).toBe(JSON.stringify({ credential: 'cred' }))
    const itemsCall = fetchMock.mock.calls.find(([url]) => String(url).endsWith('/items'))
    expect(itemsCall?.[1]?.headers).toEqual({ Authorization: 'Bearer g-token' })
    expect(sessionStorage.getItem('fridgewatch.accessToken')).toBe('g-token')
  })

  it('US-1-T-15 AC9 continuing with Google on create account signs in with no extra step', async () => {
    fetchMock.mockResolvedValueOnce(reply({ access_token: 'g-token', token_type: 'bearer' }))
    fetchMock.mockResolvedValueOnce(reply([]))
    fetchMock.mockResolvedValueOnce(reply({ id: 1, email: 'sam@gmail.com', name: 'Sam' }))
    fetchMock.mockResolvedValueOnce(reply([]))
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

    await chooseGoogleAccount()

    expect(await screen.findByRole('heading', { name: /^Welcome back/ })).toBeVisible()
    expect(screen.queryByText('Account created. Sign in to continue.')).not.toBeInTheDocument()
  })

  it('US-1-T-15 AC10 with no Google client ID neither account screen shows Google', () => {
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', '')
    // No stub Google either, so showing the button would add Google's script to the page.
    delete (window as TestWindow).google
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.queryByTestId('google-sign-in')).not.toBeInTheDocument()
    expect(screen.queryByRole('separator')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    expect(screen.getByRole('heading', { name: 'Create your account' })).toBeInTheDocument()
    expect(screen.queryByTestId('google-sign-in')).not.toBeInTheDocument()
    expect(screen.queryByRole('separator')).not.toBeInTheDocument()

    expect(document.querySelector('script[src*="accounts.google.com"]')).toBeNull()
    expect(googleId.initialize).not.toHaveBeenCalled()
  })

  it('US-1-T-15 AC10 with a client ID both account screens show the or divider and the Google button', () => {
    render(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
    expect(screen.getByRole('separator')).toHaveTextContent('or')
    expect(screen.getByTestId('google-sign-in')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Create an account' }))
    expect(screen.getByRole('separator')).toHaveTextContent('or')
    expect(screen.getByTestId('google-sign-in')).toBeInTheDocument()
  })

  it('US-1-T-15 AC9 a refused Google sign-in shows the message and stays on the screen', async () => {
    fetchMock.mockResolvedValueOnce(reply({ detail: 'Could not verify Google sign-in.' }, 401))
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    await chooseGoogleAccount()

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not sign in with Google. Please try again.')
    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(sessionStorage.getItem('fridgewatch.accessToken')).toBeNull()
  })
})
