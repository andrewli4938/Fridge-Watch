import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { GoogleSignInButton } from './GoogleSignInButton'

const GSI_SRC = 'https://accounts.google.com/gsi/client'
type TestWindow = Window & { google?: unknown }

// A stand-in for Google Identity Services, so no test loads Google's script.
function stubGoogle() {
  const id = { initialize: vi.fn(), renderButton: vi.fn() }
  ;(window as TestWindow).google = { accounts: { id } }
  return id
}

afterEach(() => {
  cleanup()
  delete (window as TestWindow).google
  document.querySelectorAll(`script[src="${GSI_SRC}"]`).forEach((script) => script.remove())
})

describe('GoogleSignInButton (US-1-T-15)', () => {
  it('US-1-T-15 AC8 initializes Google with the client ID and renders the Continue with Google button', () => {
    const id = stubGoogle()

    render(<GoogleSignInButton clientId="cid" onCredential={vi.fn()} />)

    expect(id.initialize).toHaveBeenCalledWith(expect.objectContaining({ client_id: 'cid', callback: expect.any(Function) }))
    expect(id.renderButton).toHaveBeenCalledWith(
      screen.getByTestId('google-sign-in'),
      expect.objectContaining({ text: 'continue_with' }),
    )
  })

  it('US-1-T-15 AC8 passes the chosen credential to onCredential', () => {
    const id = stubGoogle()
    const onCredential = vi.fn()
    render(<GoogleSignInButton clientId="cid" onCredential={onCredential} />)

    const { callback } = id.initialize.mock.calls[0][0]
    act(() => callback({ credential: 'abc' }))

    expect(onCredential).toHaveBeenCalledTimes(1)
    expect(onCredential).toHaveBeenCalledWith('abc')
  })

  it('US-1-T-15 AC8 loads the Google script once and renders nothing if it fails to load', () => {
    render(<GoogleSignInButton clientId="cid" onCredential={vi.fn()} />)

    const scripts = document.querySelectorAll(`script[src="${GSI_SRC}"]`)
    expect(scripts).toHaveLength(1)
    expect(screen.getByTestId('google-sign-in')).toBeInTheDocument()

    fireEvent.error(scripts[0])

    expect(screen.queryByTestId('google-sign-in')).not.toBeInTheDocument()
  })
})
