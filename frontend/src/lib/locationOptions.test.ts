import { describe, expect, it } from 'vitest'

import {
  formatCategoryLabel,
  formatParentLabel,
  parseLocationOptionValue,
  toLocationOptionValue,
} from '@/lib/locationOptions'
import type { CustomCategory } from '@/types/foodItem'

const categories: CustomCategory[] = [
  { id: 4, name: 'Cheese drawer', parent: 'fridge' },
  { id: 9, name: 'Deep Freeze', parent: 'freezer' },
]

describe('locationOptions (US-15-T-2)', () => {
  it('US-15-T-2 AC5 formats parent and custom category labels', () => {
    expect(formatParentLabel('fridge')).toBe('Fridge')
    expect(formatParentLabel('freezer')).toBe('Freezer')
    expect(formatCategoryLabel(categories[0])).toBe('Cheese drawer (Fridge)')
    expect(formatCategoryLabel(categories[1])).toBe('Deep Freeze (Freezer)')
  })

  it('US-15-T-2 AC6 encodes and parses built-in and custom location values', () => {
    expect(toLocationOptionValue('fridge')).toBe('fridge')
    expect(toLocationOptionValue('freezer', null)).toBe('freezer')
    expect(toLocationOptionValue('freezer', 9)).toBe('custom:9')

    expect(parseLocationOptionValue('custom:9', categories)).toEqual({
      category: 'freezer',
      category_id: 9,
    })
    expect(parseLocationOptionValue('freezer', categories)).toEqual({
      category: 'freezer',
      category_id: null,
    })
    // Unknown or stale custom ID falls back safely to fridge without a dangling category_id.
    expect(parseLocationOptionValue('custom:999', categories)).toEqual({
      category: 'fridge',
      category_id: null,
    })
  })
})
