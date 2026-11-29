import type { HandoffRow } from '@/pages/ScannerPage'
import { FOOD_TYPES, type FoodCategory, type FoodType, type NewBatchItem } from '@/types/foodItem'

// One row on the review screen. Dates are '' (empty) or 'YYYY-MM-DD', which is what a date
// input gives back. Shelf life is kept as the typed text so a bad value can be shown and flagged.
export interface ReviewRow {
  id: string
  barcode: string | null
  name: string
  category: FoodCategory
  category_id?: number | null
  food_type: FoodType | null
  printed_expiration_date: string
  opened_date: string
  shelf_life_input: string
  quantity: number
}

// The most of one item a single row can add. The server only needs at least 1.
export const MAX_QUANTITY = 99

function toFoodType(value: string | null): FoodType | null {
  const match = FOOD_TYPES.find((foodType) => foodType === value)
  return match ?? null
}

// Turns the rows the scanner handed off into editable review rows.
export function toReviewRows(rows: HandoffRow[]): ReviewRow[] {
  return rows.map((row, index) => ({
    id: `review-${index}`,
    barcode: row.barcode,
    name: row.name,
    category: row.category,
    ...(row.category_id != null ? { category_id: row.category_id } : {}),
    food_type: toFoodType(row.food_type),
    printed_expiration_date: '',
    opened_date: '',
    shelf_life_input: '',
    quantity: 1,
  }))
}

// The longest shelf life a row can have (10 years). Much larger values make the server's
// date math overflow, which fails the whole save.
export const MAX_SHELF_LIFE_DAYS = 3650

// Shelf life is optional, but when given it must be a whole number of days, from 1 to 3650.
export function isValidShelfLife(text: string): boolean {
  const trimmed = text.trim()
  if (trimmed === '') return true
  return /^\d+$/.test(trimmed) && Number(trimmed) >= 1 && Number(trimmed) <= MAX_SHELF_LIFE_DAYS
}

// A row has no date when the user gave neither a printed date nor an opened date.
// A shelf life alone does not count, because it is counted from the opened date.
export function hasNoDate(row: ReviewRow): boolean {
  return row.printed_expiration_date === '' && row.opened_date === ''
}

// Rows with no date come first. filter keeps the original order, so scan order is kept in each group.
export function orderForReview(rows: ReviewRow[]): ReviewRow[] {
  return [...rows.filter(hasNoDate), ...rows.filter((row) => !hasNoDate(row))]
}

export function hasBlankName(row: ReviewRow): boolean {
  return row.name.trim() === ''
}

// Why "Save all" is blocked, or null when every row is ready to save.
export function saveBlocker(rows: ReviewRow[]): string | null {
  if (rows.some(hasBlankName)) return 'Give every row a name before saving.'
  if (rows.some((row) => !isValidShelfLife(row.shelf_life_input))) {
    return 'Fix the shelf life on every row before saving.'
  }
  return null
}

// Turns review rows into the POST /items/batch body. Only called when saveBlocker(rows) is null.
export function toBatchItems(rows: ReviewRow[]): NewBatchItem[] {
  return rows.map((row) => {
    const shelfLife = row.shelf_life_input.trim()
    return {
      name: row.name.trim(),
      category: row.category,
      ...(row.category_id != null ? { category_id: row.category_id } : {}),
      food_type: row.food_type,
      barcode: row.barcode,
      printed_expiration_date: row.printed_expiration_date || null,
      opened_date: row.opened_date || null,
      shelf_life_days: shelfLife === '' ? null : Number(shelfLife),
      quantity: row.quantity,
    }
  })
}

// The only fields the bulk-action bar can change.
export type BulkChanges = Partial<Pick<ReviewRow, 'category' | 'category_id' | 'food_type' | 'opened_date'>>

// Applies the same changes to every selected row; unselected rows are returned untouched.
export function applyToSelected(rows: ReviewRow[], selectedIds: Set<string>, changes: BulkChanges): ReviewRow[] {
  return rows.map((row) => (selectedIds.has(row.id) ? { ...row, ...changes } : row))
}
