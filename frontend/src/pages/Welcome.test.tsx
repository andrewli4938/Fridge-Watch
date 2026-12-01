import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { Welcome } from '@/pages/Welcome'

function reducedMotion(matches: boolean) {
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue({
    matches,
    media: '(prefers-reduced-motion: reduce)',
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }))
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

it('US-16-T-1 AC1 shows the welcome message, logo, and all three actions', () => {
  reducedMotion(false)
  render(<Welcome onSignIn={vi.fn()} onCreateAccount={vi.fn()} />)

  expect(screen.getByText('FridgeWatch')).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Know what’s fresh. Use what you have.' })).toBeVisible()
  expect(screen.getByText(/track what’s in your refrigerator/i)).toBeVisible()
  expect(screen.getByRole('img', { name: 'FridgeWatch logo' })).toHaveAttribute('src', '/logo.svg')
  expect(screen.getByRole('button', { name: 'Create account' })).toBeEnabled()
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
  expect(screen.getByRole('button', { name: 'Skip intro' })).toBeEnabled()
})

it('US-16-T-1 AC1 shows the About us section and team when expanded', () => {
  reducedMotion(false)
  render(<Welcome onSignIn={vi.fn()} onCreateAccount={vi.fn()} />)

  const aboutUs = screen.getByText('About us')
  expect(screen.queryByText(/student team project/i)).not.toBeVisible()

  fireEvent.click(aboutUs)

  expect(screen.getByText(/student team project/i)).toBeVisible()
  expect(screen.getByRole('list', { name: 'FridgeWatch team' })).toBeVisible()
  expect(screen.getByRole('img', { name: 'Donovan portrait' })).toHaveAttribute('src', '/don.JPEG')
  expect(screen.getByRole('img', { name: 'Photo coming soon for Andrew' })).toBeVisible()
  expect(screen.getByRole('img', { name: 'Photo coming soon for Jenn' })).toBeVisible()
})

it('US-16-T-1 AC2 sends each account action to its existing screen', () => {
  reducedMotion(false)
  const onSignIn = vi.fn()
  const onCreateAccount = vi.fn()
  render(<Welcome onSignIn={onSignIn} onCreateAccount={onCreateAccount} />)

  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
  fireEvent.click(screen.getByRole('button', { name: 'Create account' }))

  expect(onSignIn).toHaveBeenCalledOnce()
  expect(onCreateAccount).toHaveBeenCalledOnce()
})

it('US-16-T-1 AC4 finishes within two seconds and Skip intro finishes immediately', () => {
  vi.useFakeTimers()
  reducedMotion(false)
  const { unmount } = render(<Welcome onSignIn={vi.fn()} onCreateAccount={vi.fn()} />)
  const welcome = screen.getByRole('main')

  expect(welcome).toHaveAttribute('data-intro-state', 'playing')
  act(() => vi.advanceTimersByTime(2000))
  expect(welcome).toHaveAttribute('data-intro-state', 'finished')

  unmount()
  render(<Welcome onSignIn={vi.fn()} onCreateAccount={vi.fn()} />)
  fireEvent.click(screen.getByRole('button', { name: 'Skip intro' }))
  expect(screen.getByRole('main')).toHaveAttribute('data-intro-state', 'finished')
})

it('US-16-T-1 AC5 starts reduced-motion users on the static final state', () => {
  reducedMotion(true)
  render(<Welcome onSignIn={vi.fn()} onCreateAccount={vi.fn()} />)

  expect(screen.getByRole('main')).toHaveAttribute('data-intro-state', 'finished')
  expect(screen.queryByRole('button', { name: 'Skip intro' })).not.toBeInTheDocument()
})

it('US-16-T-1 AC4 preserves keyboard focus when Skip intro disappears', () => {
  reducedMotion(false)
  render(<Welcome onSignIn={vi.fn()} onCreateAccount={vi.fn()} />)
  const skip = screen.getByRole('button', { name: 'Skip intro' })
  skip.focus()
  fireEvent.click(skip)

  expect(screen.getByRole('heading')).toHaveFocus()
  expect(screen.queryByRole('button', { name: 'Skip intro' })).not.toBeInTheDocument()
})

it('US-16-T-1 AC5 stops an active intro when reduced motion is enabled', () => {
  const motion = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }
  vi.stubGlobal('matchMedia', vi.fn().mockReturnValue(motion))
  const { unmount } = render(<Welcome onSignIn={vi.fn()} onCreateAccount={vi.fn()} />)
  const onChange = motion.addEventListener.mock.calls[0][1]

  act(() => {
    motion.matches = true
    onChange()
  })

  expect(screen.getByRole('main')).toHaveAttribute('data-intro-state', 'finished')
  expect(screen.queryByRole('button', { name: 'Skip intro' })).not.toBeInTheDocument()
  unmount()
  expect(motion.removeEventListener).toHaveBeenCalledWith('change', onChange)
})
