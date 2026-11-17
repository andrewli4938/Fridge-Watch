import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ReviewButton } from './ReviewButton'
import type { ScannedRow } from './ScanSessionList'

describe('ReviewButton (US-9-T-5)', () => {
  it('US-9-T-5: AC 2 - Review button is disabled when the session list is empty', () => {
    const onReview = vi.fn()
    render(<ReviewButton rows={[]} onReview={onReview} />)

    const button = screen.getByRole('button', { name: /review/i })
    expect(button).toBeDisabled()
  })

  it('US-9-T-5: AC 2 - Review button is enabled when session list has items and triggers onReview on click', () => {
    const onReview = vi.fn()
    const sampleRows: ScannedRow[] = [
      {
        id: '1',
        barcode: '012345678901',
        name: 'Whole Milk',
        food_type: 'dairy',
        category: 'fridge',
      },
    ]

    render(<ReviewButton rows={sampleRows} onReview={onReview} />)

    const button = screen.getByRole('button', { name: /review/i })
    expect(button).not.toBeDisabled()

    fireEvent.click(button)
    expect(onReview).toHaveBeenCalledTimes(1)
  })

  it('US-9-T-5: AC 2 - does not trigger onReview when clicked while disabled', () => {
    const onReview = vi.fn()

    render(<ReviewButton rows={[]} onReview={onReview} />)

    const button = screen.getByRole('button', { name: /review/i })
    fireEvent.click(button)
    expect(onReview).not.toHaveBeenCalled()
  })
})
