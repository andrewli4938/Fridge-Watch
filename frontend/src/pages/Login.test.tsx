import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Login } from './Login'

describe('Login (US-1-T-9)', () => {
  it('US-1-T-9 AC6 login page links to the register page', () => {
    const onCreateAccount = vi.fn()
    render(<Login onSubmit={vi.fn()} onCreateAccount={onCreateAccount} />)

    fireEvent.click(screen.getByRole('button', { name: 'Create an account' }))

    expect(onCreateAccount).toHaveBeenCalledTimes(1)
  })

  it('US-1-T-9 AC7 login page shows the notice and prefilled email', () => {
    render(
      <Login
        onSubmit={vi.fn()}
        onCreateAccount={vi.fn()}
        notice="Account created. Sign in to continue."
        initialEmail="sam@example.com"
      />,
    )

    expect(screen.getByText('Account created. Sign in to continue.')).toBeInTheDocument()
    expect(screen.getByLabelText('Email')).toHaveValue('sam@example.com')
    expect(screen.getByLabelText('Password')).toHaveValue('')
  })
})

describe('Login without Google (US-1-T-15)', () => {
  it('US-1-T-15 AC10 renders no Google section without Google props', () => {
    render(<Login onSubmit={vi.fn()} onCreateAccount={vi.fn()} />)

    expect(screen.queryByRole('separator')).not.toBeInTheDocument()
    expect(screen.queryByTestId('google-sign-in')).not.toBeInTheDocument()
  })
})
