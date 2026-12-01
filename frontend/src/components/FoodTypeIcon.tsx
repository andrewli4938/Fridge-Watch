import type { FoodType } from '@/types/foodItem'

interface FoodTypeIconProps {
  foodType: FoodType
}

const foodTypeLabels: Record<FoodType, string> = {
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

export function FoodTypeIcon({ foodType }: FoodTypeIconProps) {
  return (
    <img
      src={`/icon-${foodType}.svg`}
      alt={`${foodTypeLabels[foodType]} food type`}
      title={foodTypeLabels[foodType]}
      className="size-5 shrink-0"
    />
  )
}
