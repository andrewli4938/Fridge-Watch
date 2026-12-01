import { useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/Button'
import { formatCategoryLabel, parseLocationOptionValue, toLocationOptionValue } from '@/lib/locationOptions'
import type { CustomCategory, FoodCategory, FoodType, NewFoodItem } from '@/types/foodItem'

interface AddFoodDialogProps {
  categories?: CustomCategory[]
  onClose: () => void
  onSubmit: (item: NewFoodItem) => Promise<void>
}

export function AddFoodDialog({ categories = [], onClose, onSubmit }: AddFoodDialogProps) {
  const [name, setName] = useState('')
  const [category, setCategory] = useState<FoodCategory>('fridge')
  const [categoryId, setCategoryId] = useState<number | null>(null)
  const [foodType, setFoodType] = useState<FoodType | ''>('')
  const [printedExpirationDate, setPrintedExpirationDate] = useState('')
  const [openedDate, setOpenedDate] = useState('')
  const [shelfLifeDays, setShelfLifeDays] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedName = name.trim()
    if (!trimmedName) return
    setError(null)
    setIsSubmitting(true)
    try {
      await onSubmit({
        name: trimmedName,
        category,
        ...(categoryId !== null ? { category_id: categoryId } : {}),
        food_type: foodType || null,
        barcode: null,
        printed_expiration_date: printedExpirationDate || null,
        opened_date: openedDate || null,
        shelf_life_days: shelfLifeDays ? Number(shelfLifeDays) : null,
      })
      onClose()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not add food. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-5 py-8" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section role="dialog" aria-modal="true" aria-labelledby="add-food-title" className="max-h-full w-full max-w-md overflow-y-auto rounded-xl border bg-card p-6 shadow-xl">
        <h2 id="add-food-title" className="text-xl font-semibold">Add food</h2>
        <p className="mt-1 text-sm text-muted-foreground">Add food details to your inventory.</p>
        <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <label htmlFor="food-name" className="text-sm font-medium">Food name</label>
            <input
              autoFocus
              required
              id="food-name"
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              placeholder="e.g. Apples"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="food-category" className="text-sm font-medium">Storage location</label>
            <select
              id="food-category"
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
              {categories.map((cat) => (
                <option key={cat.id} value={toLocationOptionValue(cat.parent, cat.id)}>
                  {formatCategoryLabel(cat)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="food-type" className="text-sm font-medium">Food type <span className="text-muted-foreground">(optional)</span></label>
            <select id="food-type" value={foodType} onChange={(event) => setFoodType(event.target.value as FoodType | '')} className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              <option value="">Unspecified</option>
              <option value="dairy">Dairy</option>
              <option value="eggs">Eggs</option>
              <option value="meat">Meat</option>
              <option value="seafood">Seafood</option>
              <option value="produce">Produce</option>
              <option value="leftovers">Leftovers</option>
              <option value="bread">Bread</option>
              <option value="drinks">Drinks</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <label htmlFor="printed-expiration-date" className="text-sm font-medium">Expiration date <span className="text-muted-foreground">(optional)</span></label>
              <input id="printed-expiration-date" type="date" value={printedExpirationDate} onChange={(event) => setPrintedExpirationDate(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
            </div>
            <div className="space-y-2">
              <label htmlFor="opened-date" className="text-sm font-medium">Opened date <span className="text-muted-foreground">(optional)</span></label>
              <input id="opened-date" type="date" value={openedDate} onChange={(event) => setOpenedDate(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50" />
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="shelf-life-days" className="text-sm font-medium">Shelf life after opening <span className="text-muted-foreground">(optional)</span></label>
            <input id="shelf-life-days" type="number" min="1" step="1" value={shelfLifeDays} onChange={(event) => setShelfLifeDays(event.target.value)} className="h-10 w-full rounded-lg border bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50" placeholder="Number of days" />
          </div>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Adding…' : 'Add food'}</Button>
          </div>
        </form>
      </section>
    </div>
  )
}
