import { render } from '@testing-library/react'
import { expect, it } from 'vitest'

import { FoodTypeIcon } from '@/components/FoodTypeIcon'
import { FOOD_TYPES } from '@/types/foodItem'

const foodTypeLabels: Record<(typeof FOOD_TYPES)[number], string> = {
  dairy: 'Dairy',
  eggs: 'Eggs',
  meat: 'Meat',
  seafood: 'Seafood',
  produce: 'Produce',
  leftovers: 'Leftovers',
  bread: 'Bread',
  drinks: 'Drinks',
  other: 'Other',
}

it('US-16-T-1 AC1 gives each food type icon its asset and tooltip without adding an accessible name', () => {
  for (const foodType of FOOD_TYPES) {
    const { container, unmount } = render(<FoodTypeIcon foodType={foodType} />)
    const icon = container.querySelector('img')

    expect(icon).not.toBeNull()
    expect(icon).toHaveAttribute('src', `/icon-${foodType}.svg`)
    expect(icon).toHaveAttribute('alt', '')
    expect(icon).toHaveAttribute('title', foodTypeLabels[foodType])

    unmount()
  }
})
