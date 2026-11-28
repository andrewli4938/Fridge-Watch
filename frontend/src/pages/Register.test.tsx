import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Register } from './Register'

describe('Register (US-1-T-9)', () => {
  it('US-1-T-9 AC6 back link returns to sign in', () => {
    const onBackToLogin = vi.fn()
    render(<Register onSubmit={vi.fn()} onBackToLogin={onBackToLogin} />)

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
    render(<Register onSubmit={onSubmit} onBackToLogin={vi.fn()} />)

    fillAndSubmit('sam@example.com', 'password123')

    expect(await screen.findByRole('alert')).toHaveTextContent('An account with this email already exists.')
    expect(screen.getByLabelText('Email')).toHaveValue('sam@example.com')
  })

  it('US-1-T-9 AC9 shows the fallback when the server cannot be reached', async () => {
    const onSubmit = vi.fn().mockRejectedValue(new Error('Could not create your account. Please try again.'))
    render(<Register onSubmit={onSubmit} onBackToLogin={vi.fn()} />)

    fillAndSubmit('sam@example.com', 'password123')

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not create your account. Please try again.')
  })

  it('US-1-T-9 AC10 disables the button while submitting', async () => {
    // A promise that never settles keeps the request "in flight".
    const onSubmit = vi.fn().mockReturnValue(new Promise<void>(() => {}))
    render(<Register onSubmit={onSubmit} onBackToLogin={vi.fn()} />)

    fillAndSubmit('sam@example.com', 'password123')
    const button = await screen.findByRole('button', { name: 'Creating account…' })
    fireEvent.click(button)

    expect(button).toBeDisabled()
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })
})

describe('Register without Google (US-1-T-15)', () => {
  it('US-1-T-15 AC10 renders no Google section without Google props', () => {
    render(<Register onSubmit={vi.fn()} onBackToLogin={vi.fn()} />)

    expect(screen.queryByRole('separator')).not.toBeInTheDocument()
    expect(screen.queryByTestId('google-sign-in')).not.toBeInTheDocument()
  })
})
