import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Register } from './Register'

describe('Register (US-1-T-9)', () => {
  it('US-1-T-9 AC6 back link returns to sign in', () => {
    const onBackToLogin = vi.fn()
    render(<Register onSubmit={vi.fn()} onBackToLogin={onBackToLogin} onBack={vi.fn()} />)

    expect(screen.getByLabelText('Email')).toBeInTheDocument()
    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create account' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Back to sign in' }))

    expect(onBackToLogin).toHaveBeenCalledTimes(1)
  })

  function fillAndSubmit(email: string, password: string) {
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
  }

  it('US-1-T-9 AC8 shows the server message and keeps the email', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('An account with this email already exists.'))
    render(<Register onSubmit={onSubmit} onBackToLogin={vi.fn()} onBack={vi.fn()} />)

    fillAndSubmit('sam@example.com', 'password123')

    expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists.')
    expect(screen.getByLabelText('Email')).toHaveValue('sam@example.com')
  })

  it('US-1-T-9 AC9 shows the fallback when the server cannot be reached', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('Could not create your account. Please try again.'))
    render(<Register onSubmit={onSubmit} onBackToLogin={vi.fn()} onBack={vi.fn()} />)

    fillAndSubmit('sam@example.com', 'password123')

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not create your account. Please try again.')
  })

  it('US-1-T-9 AC10 disables the button while submitting', async () => {
    // A promise that never settles keeps the request "in flight".
    const onSubmit = vi.fn().mockReturnValue(new Promise<void>(() => {}))
    render(<Register onSubmit={onSubmit} onBackToLogin={vi.fn()} onBack={vi.fn()} />)

    fillAndSubmit('sam@example.com', 'password123')
    const button = await screen.findByRole('button', { name: 'Creating account…' })
    fireEvent.click(button)

    expect(button).toBeDisabled()
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })
})

describe('Register name (US-1-T-14)', () => {
  function renderRegister(onSubmit = vi.fn().mockResolvedValue(undefined)) {
    render(<Register onSubmit={onSubmit} onBackToLogin={vi.fn()} onBack={vi.fn()} />)
    return onSubmit
  }

  function fill(name: string, email: string, password: string) {
    fireEvent.change(screen.getByLabelText('Name (optional)'), { target: { value: name } })
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } })
    fireEvent.click(screen.getByRole('button', { name: 'Create account' }))
  }

  it('US-1-T-14 AC2 shows an optional Name field and passes the name to onSubmit', async () => {
    const onSubmit = renderRegister()

    expect(screen.getByLabelText('Name (optional)')).toHaveAttribute('autocomplete', 'name')
    fill('Sam', 'sam@example.com', 'password123')

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith('sam@example.com', 'password123', 'Sam'))
  })

  it('US-1-T-14 AC2 an empty name still submits without an error', async () => {
    const onSubmit = renderRegister()

    fill('', 'sam@example.com', 'password123')

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith('sam@example.com', 'password123', ''))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('US-1-T-14 AC3 a failed sign-up shows the message and keeps name, email and password', async () => {
    renderRegister(vi.fn().mockRejectedValue(new Error('An account with this email already exists.')))

    fill('Sam', 'sam@example.com', 'password123')

    expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists.')
    expect(screen.getByLabelText('Name (optional)')).toHaveValue('Sam')
    expect(screen.getByLabelText('Email')).toHaveValue('sam@example.com')
    expect(screen.getByLabelText('Password')).toHaveValue('password123')
  })
})

describe('Register redesign (US-1-T-14)', () => {
  it('US-1-T-14 AC6 Back to welcome calls onBack', () => {
    const onBack = vi.fn()
    render(<Register onSubmit={vi.fn()} onBackToLogin={vi.fn()} onBack={onBack} />)

    fireEvent.click(screen.getByRole('button', { name: 'Back to welcome' }))

    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('US-1-T-14 AC5 shows the decorative logo and phone-sized inputs that do not zoom', () => {
    const { container } = render(<Register onSubmit={vi.fn()} onBackToLogin={vi.fn()} onBack={vi.fn()} />)

    // alt="" marks the logo decorative: the "FridgeWatch" text next to it names the app.
    expect(container.querySelector('img[src="/logo.svg"]')).toHaveAttribute('alt', '')
    // 16px text (text-base) stops iPhone Safari zooming on focus; h-12 is a 48px touch target.
    for (const label of ['Name (optional)', 'Email', 'Password']) {
      expect(screen.getByLabelText(label)).toHaveClass('text-base', 'h-12')
    }
    expect(screen.getByLabelText('Email')).toHaveAttribute('autocapitalize', 'none')
  })
})

describe('Register without Google (US-1-T-15)', () => {
  it('US-1-T-15 AC10 renders no Google section without Google props', () => {
    render(<Register onSubmit={vi.fn()} onBackToLogin={vi.fn()} onBack={vi.fn()} />)

    expect(screen.queryByRole('separator')).not.toBeInTheDocument()
    expect(screen.queryByTestId('google-sign-in')).not.toBeInTheDocument()
  })
})

describe('Google sign-in in progress (US-1-T-15)', () => {
  afterEach(() => {
    delete (window as Window & { google?: unknown }).google
  })

  it('US-1-T-15 AC9 a Google sign-in in progress disables the form and ignores a second Google choice', async () => {
    const id = { initialize: vi.fn(), renderButton: vi.fn() }
    ;(window as Window & { google?: unknown }).google = { accounts: { id } }
    // Never settles, so the sign-in stays in progress for the whole test.
    const onGoogleCredential = vi.fn(() => new Promise<void>(() => {}))
    render(<Register onSubmit={vi.fn()} onBackToLogin={vi.fn()} onBack={vi.fn()} googleClientId="cid" onGoogleCredential={onGoogleCredential} />)
    const { callback } = id.initialize.mock.calls[0][0]

    await act(async () => { callback({ credential: 'first' }) })
    await act(async () => { callback({ credential: 'second' }) })

    expect(onGoogleCredential).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Creating account…' })).toBeDisabled()
  })
})
