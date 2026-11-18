import { fireEvent, render, screen } from '@testing-library/react'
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

    // Register answers 201; the inventory load after sign-in answers an empty list.
    globalThis.fetch = vi.fn().mockImplementation(async (url: string) => (
      url.endsWith('/auth/register')
        ? { ok: true, status: 201, json: async () => ({ id: 1, email: 'sam@example.com' }) }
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
