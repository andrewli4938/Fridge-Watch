import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Login } from './Login'

describe('Login (US-1-T-9)', () => {
  it('US-1-T-9 AC6 login page links to the register page', () => {
    const onCreateAccount = vi.fn()
    render(<Login onSubmit={vi.fn()} onCreateAccount={onCreateAccount} onBack={vi.fn()} />)

    fireEvent.click(screen.getByRole('button', { name: 'Create an account' }))

    expect(onCreateAccount).toHaveBeenCalledTimes(1)
  })

  it('US-1-T-9 AC7 login page shows the notice and prefilled email', () => {
    render(
      <Login
        onSubmit={vi.fn()}
        onCreateAccount={vi.fn()}
        onBack={vi.fn()}
        notice="Account created. Sign in to continue."
        initialEmail="sam@example.com"
      />,
    )

    expect(screen.getByText('Account created. Sign in to continue.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveValue('sam@example.com')
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })
})

describe('Login redesign (US-1-T-14)', () => {
  it('US-1-T-14 AC6 Back to welcome calls onBack', () => {
    const onBack = vi.fn()
    render(<Login onSubmit={vi.fn()} onCreateAccount={vi.fn()} onBack={onBack} />)

    fireEvent.click(screen.getByRole('button', { name: 'Back to welcome' }))

    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('US-1-T-14 AC5 shows the decorative logo and phone-sized inputs that do not zoom', () => {
    const { container } = render(<Login onSubmit={vi.fn()} onCreateAccount={vi.fn()} onBack={vi.fn()} />)

    // alt="" marks the logo decorative: the "FridgeWatch" text next to it names the app.
    expect(container.querySelector('img[src="/logo.svg"]')).toHaveAttribute('alt', '')
    // 16px text (text-base) stops iPhone Safari zooming on focus; h-12 is a 48px touch target.
    for (const label of ['Email', 'Password']) {
      expect(screen.getByLabelText(label)).toHaveClass('text-base', 'h-12')
    }
    expect(screen.getByLabelText('Email')).toHaveAttribute('autocapitalize', 'none')
  })
})

describe('Login without Google (US-1-T-15)', () => {
  it('US-1-T-15 AC10 renders no Google section without Google props', () => {
    render(<Login onSubmit={vi.fn()} onCreateAccount={vi.fn()} onBack={vi.fn()} />)

    expect(screen.queryByRole('separator')).not.toBeInTheDocument()
    expect(screen.queryByTestId('google-sign-in')).not.toBeInTheDocument()
  })
})
