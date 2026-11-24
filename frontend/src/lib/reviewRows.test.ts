import { describe, expect, it } from 'vitest'

import {
  applyToSelected, hasNoDate, isValidShelfLife, orderForReview, saveBlocker, toBatchItems, toReviewRows, type ReviewRow,
} from '@/lib/reviewRows'

function reviewRow(id: string, changes: Partial<ReviewRow> = {}): ReviewRow {
  return {
    id, barcode: null, name: id, category: 'fridge', food_type: null,
    printed_expiration_date: '', opened_date: '', shelf_life_input: '', quantity: 1, ...changes,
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

describe('quantity', () => {
  it('US-7-T-2 AC1 every review row starts at quantity 1', () => {
    const rows = toReviewRows([{ barcode: null, name: 'Milk', category: 'fridge', food_type: null }])
    expect(rows[0].quantity).toBe(1)
  })
})

describe('saveBlocker', () => {
  const NAME_MESSAGE = 'Give every row a name before saving.'
  const SHELF_LIFE_MESSAGE = 'Fix the shelf life on every row before saving.'

  it('US-7-T-2 AC3 allows saving when every row is named and valid', () => {
    expect(saveBlocker([reviewRow('a'), reviewRow('b', { shelf_life_input: '7' })])).toBeNull()
  })

  it('US-7-T-2 AC2 blocks a blank name, including one made of spaces', () => {
    expect(saveBlocker([reviewRow('a'), reviewRow('b', { name: '' })])).toBe(NAME_MESSAGE)
    expect(saveBlocker([reviewRow('a', { name: '   ' })])).toBe(NAME_MESSAGE)
  })

  it('US-7-T-2 AC3 blocks an invalid shelf life', () => {
    expect(saveBlocker([reviewRow('a', { shelf_life_input: '2.5' })])).toBe(SHELF_LIFE_MESSAGE)
  })

  it('reports the name problem first when both exist', () => {
    expect(saveBlocker([reviewRow('a', { name: '', shelf_life_input: 'abc' })])).toBe(NAME_MESSAGE)
  })
})

describe('toBatchItems', () => {
  it('US-7-T-2 AC4 sends trimmed names, nulls for blanks, numbers for shelf life, and the quantity', () => {
    const rows = [
      reviewRow('a', {
        name: '  Greek Yogurt ', barcode: '111', food_type: 'dairy',
        printed_expiration_date: '2026-12-01', shelf_life_input: ' 7 ', quantity: 3,
      }),
      reviewRow('b', { name: 'Peas', category: 'freezer', opened_date: '2026-11-20' }),
    ]
    expect(toBatchItems(rows)).toEqual([
      {
        name: 'Greek Yogurt', category: 'fridge', food_type: 'dairy', barcode: '111',
        printed_expiration_date: '2026-12-01', opened_date: null, shelf_life_days: 7, quantity: 3,
      },
      {
        name: 'Peas', category: 'freezer', food_type: null, barcode: null,
        printed_expiration_date: null, opened_date: '2026-11-20', shelf_life_days: null, quantity: 1,
      },
    ])
  })

  it('gives an empty batch for no rows', () => {
    expect(toBatchItems([])).toEqual([])
  })
})

describe('applyToSelected', () => {
  const rows = [reviewRow('a'), reviewRow('b', { food_type: 'dairy' }), reviewRow('c', { food_type: 'meat' })]

  it('US-7-T-3 AC3 sets the location on the selected rows only', () => {
    const result = applyToSelected(rows, new Set(['a', 'c']), { category: 'freezer' })
    expect(result.map((row) => row.category)).toEqual(['freezer', 'fridge', 'freezer'])
    expect(result[1]).toBe(rows[1])
  })

  it('US-7-T-3 AC4 can clear the food type with null', () => {
    const result = applyToSelected(rows, new Set(['b', 'c']), { food_type: null })
    expect(result.map((row) => row.food_type)).toEqual([null, null, null])
    expect(result[0]).toBe(rows[0])
  })

  it('US-7-T-3 AC5 sets the opened date on the selected rows only', () => {
    const result = applyToSelected(rows, new Set(['b']), { opened_date: '2026-11-20' })
    expect(result.map((row) => row.opened_date)).toEqual(['', '2026-11-20', ''])
  })

  it('changes nothing for an empty selection or an empty list', () => {
    expect(applyToSelected(rows, new Set(), { category: 'freezer' })).toEqual(rows)
    expect(applyToSelected([], new Set(['a']), { category: 'freezer' })).toEqual([])
  })
})
