import { formatCategoryLabel, parseLocationOptionValue, toLocationOptionValue } from '@/lib/locationOptions'
import type { CustomCategory } from '@/types/foodItem'

export type StorageLocation = 'fridge' | 'freezer'

export interface LocationPickerProps {
  value: StorageLocation
  categoryId?: number | null
  categories?: CustomCategory[]
  onChange: (value: StorageLocation) => void
  onCategoryChange?: (category: StorageLocation, categoryId: number | null) => void
  disabled?: boolean
  className?: string
}

export function LocationPicker({
  value,
  categoryId = null,
  categories = [],
  onChange,
  onCategoryChange,
  disabled = false,
  className = '',
}: LocationPickerProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`.trim()}>
      <label
        htmlFor="location-picker-select"
        className="text-sm font-medium text-foreground whitespace-nowrap"
      >
        Adding to:
      </label>
      <select
        id="location-picker-select"
        aria-label="Location"
        value={toLocationOptionValue(value, categoryId)}
        disabled={disabled}
        onChange={(e) => {
          const parsed = parseLocationOptionValue(e.target.value, categories)
          onChange(parsed.category)
          onCategoryChange?.(parsed.category, parsed.category_id)
        }}
        className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
      >
        <option value="fridge">Fridge</option>
        <option value="freezer">Freezer</option>
        {categories.map((cat) => (
          <option key={cat.id} value={toLocationOptionValue(cat.parent, cat.id)}>
            {formatCategoryLabel(cat)}
          </option>
        ))}
      </select>
    </div>
  )
}
