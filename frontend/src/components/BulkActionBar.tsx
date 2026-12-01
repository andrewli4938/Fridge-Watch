import { useState } from 'react'

import { Button } from '@/components/ui/Button'
import { formatCategoryLabel, parseLocationOptionValue } from '@/lib/locationOptions'
import type { BulkChanges } from '@/lib/reviewRows'
import { FOOD_TYPES, type CustomCategory, type FoodCategory, type FoodType } from '@/types/foodItem'

export interface BulkActionBarProps {
  selectedCount: number
  categories?: CustomCategory[]
  onApply: (changes: BulkChanges) => void
  onClear: () => void
}

const LOCATIONS: FoodCategory[] = ['fridge', 'freezer']
const fieldClass =
  'h-8 rounded-md border border-input bg-background px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'

export function BulkActionBar({ selectedCount, categories = [], onApply, onClear }: BulkActionBarProps) {
  // '' means nothing chosen yet, which keeps that field's Apply disabled.
  const [location, setLocation] = useState('')
  // 'none' is the "None" choice (no food type); it must differ from '' (nothing chosen).
  const [foodType, setFoodType] = useState<FoodType | 'none' | ''>('')
  const [openedDate, setOpenedDate] = useState('')

  return (
    <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-xl border bg-muted/40 p-3 text-sm">
      <div className="flex items-center gap-2">
        <span className="font-medium">{selectedCount} selected</span>
        <Button variant="ghost" size="sm" onClick={onClear}>Clear selection</Button>
      </div>

      <div className="flex items-center gap-2">
        <select
          aria-label="Set location"
          className={fieldClass}
          value={location}
          onChange={(event) => setLocation(event.target.value)}
        >
          <option value="">Choose…</option>
          {LOCATIONS.map((value) => <option key={value} value={value}>{value}</option>)}
          {categories.map((cat) => (
            <option key={cat.id} value={`custom:${cat.id}`}>{formatCategoryLabel(cat)}</option>
          ))}
        </select>
        <Button
          variant="outline"
          size="sm"
          disabled={location === ''}
          onClick={() => {
            if (location === '') return
            onApply(parseLocationOptionValue(location, categories))
          }}
        >
          Apply location
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <select
          aria-label="Set food type"
          className={fieldClass}
          value={foodType}
          onChange={(event) => setFoodType(event.target.value as FoodType | 'none' | '')}
        >
          <option value="">Choose…</option>
          <option value="none">None</option>
          {FOOD_TYPES.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <Button
          variant="outline"
          size="sm"
          disabled={foodType === ''}
          onClick={() => { if (foodType !== '') onApply({ food_type: foodType === 'none' ? null : foodType }) }}
        >
          Apply food type
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="date"
          aria-label="Set opened date"
          className={fieldClass}
          value={openedDate}
          onChange={(event) => setOpenedDate(event.target.value)}
        />
        <Button
          variant="outline"
          size="sm"
          disabled={openedDate === ''}
          onClick={() => onApply({ opened_date: openedDate })}
        >
          Apply opened date
        </Button>
      </div>
    </div>
  )
}
