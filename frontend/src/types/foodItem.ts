export type FoodStatus = 'fresh' | 'expiring_soon' | 'expired' | 'unknown'
export type FoodCategory = 'fridge' | 'freezer'

export interface CustomCategory {
  id: number
  name: string
  parent: FoodCategory
}

export interface FoodItem {
  id: number
  name: string
  printed_expiration_date: string | null
  opened_date: string | null
  shelf_life_days: number | null
  expiration_override_date?: string | null
  effective_expiration_date: string | null
  status: FoodStatus
  category: FoodCategory
  category_id?: number | null
  food_type?: FoodType | null
  barcode?: string | null
}

export type NewFoodItem = Omit<FoodItem, 'id' | 'expiration_override_date' | 'effective_expiration_date' | 'status'>

export interface UpdateFoodItem {
  name?: string
  food_type?: FoodType | null
  category?: FoodCategory
  category_id?: number | null
  printed_expiration_date?: string | null
  opened_date?: string | null
  shelf_life_days?: number | null
  expiration_override_date?: string | null
}

// The allowed food types, copied from docs/api-contract.md.
export const FOOD_TYPES = ['dairy', 'eggs', 'meat', 'seafood', 'produce', 'leftovers', 'bread', 'drinks', 'other'] as const
export type FoodType = (typeof FOOD_TYPES)[number]

// One entry of the POST /items/batch body: the POST /items fields plus how many to create.
export interface NewBatchItem {
  name: string
  category: FoodCategory
  category_id?: number | null
  food_type: FoodType | null
  barcode: string | null
  printed_expiration_date: string | null
  opened_date: string | null
  shelf_life_days: number | null
  quantity: number
}
