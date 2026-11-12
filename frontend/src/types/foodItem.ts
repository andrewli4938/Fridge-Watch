export type FoodStatus = 'fresh' | 'expiring_soon' | 'expired' | 'unknown'

export interface FoodItem {
  id: number
  name: string
  printed_expiration_date: string | null
  opened_date: string | null
  shelf_life_days: number | null
  effective_expiration_date: string | null
  status: FoodStatus
  category: 'fridge' | 'freezer' | 'unknown'

}
