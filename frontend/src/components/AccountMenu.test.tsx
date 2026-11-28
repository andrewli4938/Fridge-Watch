import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { AccountMenu } from './AccountMenu'

describe('AccountMenu (US-1-T-14)', () => {
  it('US-1-T-14 AC7 shows an Account button with the menu closed', () => {
    render(<AccountMenu onLogout={vi.fn()} />)

    expect(screen.getByRole('button', { name: 'Account' })).toHaveAttribute('aria-haspopup', 'menu')
    expect(screen.queryByRole('menuitem')).not.toBeInTheDocument()
  })

  it('US-1-T-14 AC7 choosing Log out from the menu calls onLogout once and closes the menu', async () => {
    const onLogout = vi.fn()
    render(<AccountMenu onLogout={onLogout} />)

    fireEvent.click(screen.getByRole('button', { name: 'Account' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Log out' }))

    expect(onLogout).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(screen.queryByRole('menuitem')).not.toBeInTheDocument())
  })

  it('US-1-T-14 AC7 Escape closes the menu without logging out', async () => {
    const onLogout = vi.fn()
    render(<AccountMenu onLogout={onLogout} />)

    fireEvent.click(screen.getByRole('button', { name: 'Account' }))
    const item = await screen.findByRole('menuitem', { name: 'Log out' })
    fireEvent.keyDown(item, { key: 'Escape' })

    await waitFor(() => expect(screen.queryByRole('menuitem')).not.toBeInTheDocument())
    expect(onLogout).not.toHaveBeenCalled()
  })
})
