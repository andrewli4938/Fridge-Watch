import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { AddToHomeScreenHint } from '@/components/AddToHomeScreenHint'

describe('AddToHomeScreenHint (#139)', () => {
  afterEach(() => {
    cleanup()
  })

  it('calls onDismiss when the close button is clicked', () => {
    const onDismiss = vi.fn()
    render(<AddToHomeScreenHint visible onDismiss={onDismiss} />)

    expect(screen.getByRole('note', { name: 'Add FridgeWatch to your Home Screen' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Dismiss home screen banner' }))

    expect(onDismiss).toHaveBeenCalledOnce()
  })
})
