import type { FoodItem } from '@/types/foodItem'

// Fixed fixtures for the UI preview; real expiration statuses come from GET /items.
export const previewItems: FoodItem[] = [
  { id: 1, name: 'Greek yogurt', printed_expiration_date: '2026-11-03', opened_date: null, shelf_life_days: null, effective_expiration_date: '2026-11-03', status: 'expiring_soon', category: 'fridge', food_type: 'dairy' },
  { id: 2, name: 'Baby spinach', printed_expiration_date: '2026-11-04', opened_date: null, shelf_life_days: null, effective_expiration_date: '2026-11-04', status: 'expiring_soon', category: 'fridge', food_type: 'produce' },
  { id: 3, name: 'Strawberries', printed_expiration_date: '2026-11-06', opened_date: null, shelf_life_days: null, effective_expiration_date: '2026-11-06', status: 'fresh', category: 'fridge', food_type: 'produce' },
  { id: 4, name: 'Whole milk', printed_expiration_date: '2026-11-08', opened_date: null, shelf_life_days: null, effective_expiration_date: '2026-11-08', status: 'fresh', category: 'fridge', food_type: 'dairy' },
  { id: 5, name: 'Eggs', printed_expiration_date: '2026-11-12', opened_date: null, shelf_life_days: null, effective_expiration_date: '2026-11-12', status: 'fresh', category: 'fridge', food_type: 'eggs' },
  { id: 6, name: 'Cheddar cheese', printed_expiration_date: '2026-11-18', opened_date: null, shelf_life_days: null, effective_expiration_date: '2026-11-18', status: 'fresh', category: 'fridge', food_type: 'dairy' },
]
