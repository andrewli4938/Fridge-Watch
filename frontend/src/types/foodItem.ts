export type FoodStatus = 'fresh' | 'expiring_soon' | 'expired' | 'unknown'
export type FoodCategory = 'fridge' | 'freezer' | 'unknown'

export interface FoodItem {
  id: number
  name: string
  printed_expiration_date: string | null
  opened_date: string | null
  shelf_life_days: number | null
  effective_expiration_date: string | null
  status: FoodStatus
  category: FoodCategory

}

export type NewFoodItem = Omit<FoodItem, 'id' | 'effective_expiration_date' | 'status'>
