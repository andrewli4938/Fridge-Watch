import { useRef, useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/Button'
import { formatCategoryLabel, parseLocationOptionValue, toLocationOptionValue } from '@/lib/locationOptions'
import { FOOD_TYPES, type CustomCategory, type FoodCategory, type FoodItem, type FoodType, type UpdateFoodItem } from '@/types/foodItem'

interface EditFoodDialogProps {
  item: FoodItem
  categories?: CustomCategory[]
  onClose: () => void
  onSubmit: (changes: UpdateFoodItem) => Promise<void>
}

function formatFoodType(foodType: FoodType): string {
  return `${foodType[0].toUpperCase()}${foodType.slice(1)}`
}

export function EditFoodDialog({ item, categories = [], onClose, onSubmit }: EditFoodDialogProps) {
  const [name, setName] = useState(item.name)
  const [category, setCategory] = useState<FoodCategory>(item.category)
  const [categoryId, setCategoryId] = useState<number | null>(item.category_id ?? null)
  const [foodType, setFoodType] = useState<FoodType | ''>(item.food_type ?? '')
  const [printedExpirationDate, setPrintedExpirationDate] = useState(item.printed_expiration_date ?? '')
  const [openedDate, setOpenedDate] = useState(item.opened_date ?? '')
  const [shelfLifeDays, setShelfLifeDays] = useState(item.shelf_life_days?.toString() ?? '')
  const [expirationOverrideDate, setExpirationOverrideDate] = useState(item.expiration_override_date ?? '')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestPending = useRef(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName || requestPending.current) return

    requestPending.current = true
    setError(null)
    setIsSubmitting(true)
    try {
      await onSubmit({
        name: trimmedName,
        category,
        category_id: categoryId,
        food_type: foodType || null,
        printed_expiration_date: printedExpirationDate || null,
        opened_date: openedDate || null,
        shelf_life_days: shelfLifeDays ? Number(shelfLifeDays) : null,
        expiration_override_date: expirationOverrideDate || null,
      })
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save changes. Please try again.')
    } finally {
      requestPending.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-5 py-8" onMouseDown={(event) => {
      if (!isSubmitting && event.target === event.currentTarget) onClose()
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="edit-food-title" className="max-h-full w-full max-w-md overflow-y-auto rounded-xl border bg-card p-6 shadow-xl">
        <h2 id="edit-food-title" className="text-xl font-semibold">Edit food</h2>
        <p className="mt-1 text-sm text-muted-foreground">Update this item's inventory details.</p>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label htmlFor="edit-food-name" className="text-sm font-medium">Food name</label>
            <input
              autoFocus
              required
              id="edit-food-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="edit-food-category" className="text-sm font-medium">Storage location</label>
            <select
              id="edit-food-category"
              value={toLocationOptionValue(category, categoryId)}
              onChange={(event) => {
                const parsed = parseLocationOptionValue(event.target.value, categories)
                setCategory(parsed.category)
                setCategoryId(parsed.category_id)
              }}
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <option value="fridge">Fridge</option>
              <option value="freezer">Freezer</option>
              {categories.map((customCategory) => (
                <option key={customCategory.id} value={toLocationOptionValue(customCategory.parent, customCategory.id)}>
                  {formatCategoryLabel(customCategory)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="edit-food-type" className="text-sm font-medium">Food type <span className="text-muted-foreground">(optional)</span></label>
            <select id="edit-food-type" value={foodType} onChange={(event) => setFoodType(event.target.value as FoodType | '')} className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              <option value="">Unspecified</option>
              {FOOD_TYPES.map((type) => <option key={type} value={type}>{formatFoodType(type)}</option>)}
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="edit-printed-expiration-date" className="text-sm font-medium">Printed expiration date <span className="text-muted-foreground">(optional)</span></label>
              <input id="edit-printed-expiration-date" type="date" value={printedExpirationDate} onChange={(event) => setPrintedExpirationDate(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
            </div>
            <div className="space-y-2">
              <label htmlFor="edit-opened-date" className="text-sm font-medium">Opened date <span className="text-muted-foreground">(optional)</span></label>
              <input id="edit-opened-date" type="date" value={openedDate} onChange={(event) => setOpenedDate(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="edit-shelf-life-days" className="text-sm font-medium">Shelf life after opening <span className="text-muted-foreground">(optional)</span></label>
            <input id="edit-shelf-life-days" type="number" min="1" step="1" value={shelfLifeDays} onChange={(event) => setShelfLifeDays(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
          </div>
          <div className="space-y-2">
            <label htmlFor="edit-expiration-override-date" className="text-sm font-medium">Manual expiration date <span className="text-muted-foreground">(optional)</span></label>
            <input id="edit-expiration-override-date" type="date" value={expirationOverrideDate} onChange={(event) => setExpirationOverrideDate(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
            <p className="text-xs text-muted-foreground">When set, this date replaces the calculated expiration date.</p>
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : 'Save changes'}</Button>
          </div>
        </form>
      </section>
    </div>
  )
}
