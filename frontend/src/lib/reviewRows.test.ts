import { describe, expect, it } from 'vitest'

import { hasNoDate, isValidShelfLife, orderForReview, toReviewRows, type ReviewRow } from '@/lib/reviewRows'

function reviewRow(id: string, changes: Partial<ReviewRow> = {}): ReviewRow {
  return {
    id, barcode: null, name: id, category: 'fridge', food_type: null,
    printed_expiration_date: '', opened_date: '', shelf_life_input: '', ...changes,
  }
}

describe('toReviewRows', () => {
  it('US-7-T-1 AC2 keeps the scanned values and starts dates and shelf life blank', () => {
    const rows = toReviewRows([
      { barcode: '123', name: 'Greek Yogurt', category: 'fridge', food_type: 'dairy' },
      { barcode: null, name: 'Peas', category: 'freezer', food_type: null },
    ])
    expect(rows).toEqual([
      reviewRow('review-0', { barcode: '123', name: 'Greek Yogurt', food_type: 'dairy' }),
      reviewRow('review-1', { name: 'Peas', category: 'freezer' }),
    ])
  })

  it('US-7-T-1 AC3 turns a food type outside the contract list into null', () => {
    const [row] = toReviewRows([{ barcode: '9', name: '', category: 'unknown', food_type: 'snacks' }])
    expect(row.food_type).toBeNull()
    expect(row.name).toBe('')
  })

  it('gives an empty list for no rows', () => {
    expect(toReviewRows([])).toEqual([])
  })
})

describe('isValidShelfLife', () => {
  it('US-7-T-1 AC6 accepts blank or whole days of at least 1', () => {
    for (const text of ['', '  ', '5', '14']) expect(isValidShelfLife(text)).toBe(true)
  })

  it('US-7-T-1 AC6 accepts up to 3650 days and rejects anything longer', () => {
    expect(isValidShelfLife('3650')).toBe(true)
    for (const text of ['3651', '3000000', '99999999999']) expect(isValidShelfLife(text)).toBe(false)
  })

  it('US-7-T-1 AC6 rejects zero, decimals, negatives and words', () => {
    for (const text of ['0', '2.5', '-3', 'abc', '5 days']) expect(isValidShelfLife(text)).toBe(false)
  })
})

describe('hasNoDate', () => {
  it('US-7-T-1 AC8 is true when neither date is set, even with a shelf life', () => {
    expect(hasNoDate(reviewRow('a'))).toBe(true)
    expect(hasNoDate(reviewRow('a', { shelf_life_input: '5' }))).toBe(true)
  })

  it('US-7-T-1 AC8 is false when either date is set', () => {
    expect(hasNoDate(reviewRow('a', { printed_expiration_date: '2026-12-01' }))).toBe(false)
    expect(hasNoDate(reviewRow('a', { opened_date: '2026-11-20' }))).toBe(false)
  })
})

describe('orderForReview', () => {
  it('US-7-T-1 AC9 lists undated rows first and keeps scan order in each group', () => {
    const rows = [
      reviewRow('a', { printed_expiration_date: '2026-12-01' }),
      reviewRow('b'),
      reviewRow('c', { opened_date: '2026-11-20' }),
      reviewRow('d'),
    ]
    expect(orderForReview(rows).map((row) => row.id)).toEqual(['b', 'd', 'a', 'c'])
  })

  it('keeps the order when every row is undated, and handles an empty list', () => {
    const rows = [reviewRow('a'), reviewRow('b'), reviewRow('c')]
    expect(orderForReview(rows).map((row) => row.id)).toEqual(['a', 'b', 'c'])
    expect(orderForReview([])).toEqual([])
  })
})
