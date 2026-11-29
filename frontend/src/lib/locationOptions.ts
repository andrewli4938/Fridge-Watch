import type { CustomCategory, FoodCategory } from '@/types/foodItem'

const CUSTOM_PREFIX = 'custom:'

export function formatParentLabel(parent: FoodCategory): string {
  return parent === 'freezer' ? 'Freezer' : 'Fridge'
}

export function formatCategoryLabel(category: CustomCategory): string {
  return `${category.name} (${formatParentLabel(category.parent)})`
}

export function toLocationOptionValue(
  category: FoodCategory,
  categoryId?: number | null,
): string {
  if (categoryId != null) return `${CUSTOM_PREFIX}${categoryId}`
  return category
}

export function parseLocationOptionValue(
  value: string,
  categories: CustomCategory[],
): { category: FoodCategory; category_id: number | null } {
  if (value.startsWith(CUSTOM_PREFIX)) {
    const id = Number(value.slice(CUSTOM_PREFIX.length))
    const match = categories.find((cat) => cat.id === id)
    if (match) return { category: match.parent, category_id: match.id }
  }
  return {
    category: value === 'freezer' ? 'freezer' : 'fridge',
    category_id: null,
  }
}
