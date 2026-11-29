import { useState } from 'react'

import { BulkActionBar } from '@/components/BulkActionBar'
import { Button } from '@/components/ui/Button'
import {
  MAX_QUANTITY, MAX_SHELF_LIFE_DAYS, applyToSelected, hasBlankName, hasNoDate, isValidShelfLife, orderForReview, saveBlocker, toBatchItems,
  toReviewRows, type ReviewRow,
} from '@/lib/reviewRows'
import { formatCategoryLabel, parseLocationOptionValue, toLocationOptionValue } from '@/lib/locationOptions'
import type { HandoffRow } from '@/pages/ScannerPage'
import { FOOD_TYPES, type CustomCategory, type FoodCategory, type FoodType, type NewBatchItem } from '@/types/foodItem'

export interface ReviewPageProps {
  rows: HandoffRow[]
  categories?: CustomCategory[]
  onBack: () => void
  // Saves the rows; rejects with a readable Error when the save fails.
  onSave: (items: NewBatchItem[]) => Promise<void>
}

const LOCATIONS: FoodCategory[] = ['fridge', 'freezer']
const inputClass =
  'h-8 w-full rounded-md border border-input bg-background px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring'

export function ReviewPage({ rows, categories = [], onBack, onSave }: ReviewPageProps) {
  // The scanned rows are copied once; from here on the edits live on this screen only.
  const [reviewRows, setReviewRows] = useState<ReviewRow[]>(() => toReviewRows(rows))

  function updateRow(id: string, changes: Partial<ReviewRow>) {
    setReviewRows((current) => current.map((row) => (row.id === id ? { ...row, ...changes } : row)))
  }

  // null when every row is ready; otherwise the reason "Save all" is disabled.
  const blocker = saveBlocker(reviewRows)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  async function handleSave() {
    setIsSaving(true)
    setSaveError(null)
    try {
      // On success App shows the inventory, so this screen goes away.
      await onSave(toBatchItems(reviewRows))
    } catch (error) {
      // The rows are untouched, so the user can fix things and try again.
      setSaveError(error instanceof Error ? error.message : 'Could not save your food. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  // Ids of the ticked rows. Ids don't change when rows are reordered, so ticks follow their rows.
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const allSelected = reviewRows.length > 0 && reviewRows.every((row) => selectedIds.has(row.id))

  function toggleRow(id: string) {
    setSelectedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAll() {
    setSelectedIds(allSelected ? new Set() : new Set(reviewRows.map((row) => row.id)))
  }

  function removeRow(id: string) {
    setReviewRows((current) => current.filter((row) => row.id !== id))
    setSelectedIds((current) => {
      const next = new Set(current)
      next.delete(id)
      return next
    })
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Review scanned food</h1>
        <Button variant="outline" size="sm" disabled={isSaving} onClick={onBack}>Back to inventory</Button>
      </div>

      {selectedIds.size > 0 && (
        // Locked while saving like the table. min-w-0 lets the bar wrap at phone width.
        <fieldset disabled={isSaving} className="min-w-0">
          <BulkActionBar
            selectedCount={selectedIds.size}
            categories={categories}
            onApply={(changes) => setReviewRows((current) => applyToSelected(current, selectedIds, changes))}
            onClear={() => setSelectedIds(new Set())}
          />
        </fieldset>
      )}

      {reviewRows.length === 0 ? (
        <p className="mt-6 rounded-xl border bg-card p-6 text-center text-sm text-muted-foreground">
          Nothing to review.
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border bg-card">
          {/* While saving, every control in the table is disabled, so no edit can be lost. */}
          <fieldset disabled={isSaving}>
            <table className="w-full min-w-[56rem] text-left text-sm">
              <thead className="border-b text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2">
                    <input type="checkbox" aria-label="Select all" checked={allSelected} onChange={toggleAll} />
                  </th>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Location</th>
                  <th className="px-3 py-2 font-medium">Food type</th>
                  <th className="px-3 py-2 font-medium">Printed date</th>
                  <th className="px-3 py-2 font-medium">Opened date</th>
                  <th className="px-3 py-2 font-medium">Shelf life (days)</th>
                  <th className="px-3 py-2 font-medium">Qty</th>
                  <th className="px-3 py-2"><span className="sr-only">Remove</span></th>
                </tr>
              </thead>
              <tbody>
                {orderForReview(reviewRows).map((row, index) => {
                  const n = index + 1
                  const shelfLifeIsValid = isValidShelfLife(row.shelf_life_input)
                  const shelfLifeErrorId = `${row.id}-shelf-life-error`
                  return (
                    <tr key={row.id} className="border-b last:border-b-0 align-top">
                      <td className="px-3 py-2">
                        <input
                          type="checkbox"
                          aria-label={`Select row ${n}`}
                          checked={selectedIds.has(row.id)}
                          onChange={() => toggleRow(row.id)}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          aria-label={`Name for row ${n}`}
                          aria-invalid={hasBlankName(row)}
                          className={`${inputClass} aria-invalid:border-destructive`}
                          value={row.name}
                          placeholder="Product name"
                          onChange={(event) => updateRow(row.id, { name: event.target.value })}
                        />
                        {hasNoDate(row) && (
                          <span className="mt-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-100">
                            No date
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <select
                          aria-label={`Location for row ${n}`}
                          className={inputClass}
                          value={toLocationOptionValue(row.category, row.category_id)}
                          onChange={(event) => updateRow(row.id, parseLocationOptionValue(event.target.value, categories))}
                        >
                          {LOCATIONS.map((location) => (
                            <option key={location} value={location}>{location}</option>
                          ))}
                          {categories.map((cat) => (
                            <option key={cat.id} value={`custom:${cat.id}`}>{formatCategoryLabel(cat)}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <select
                          aria-label={`Food type for row ${n}`}
                          className={inputClass}
                          value={row.food_type ?? ''}
                          // The "None" option has the value '', which is stored as null.
                          onChange={(event) =>
                            updateRow(row.id, { food_type: (event.target.value || null) as FoodType | null })
                          }
                        >
                          <option value="">None</option>
                          {FOOD_TYPES.map((foodType) => (
                            <option key={foodType} value={foodType}>{foodType}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="date"
                          aria-label={`Printed date for row ${n}`}
                          className={inputClass}
                          value={row.printed_expiration_date}
                          onChange={(event) => updateRow(row.id, { printed_expiration_date: event.target.value })}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="date"
                          aria-label={`Opened date for row ${n}`}
                          className={inputClass}
                          value={row.opened_date}
                          onChange={(event) => updateRow(row.id, { opened_date: event.target.value })}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          inputMode="numeric"
                          aria-label={`Shelf life (days) for row ${n}`}
                          aria-invalid={!shelfLifeIsValid}
                          aria-describedby={shelfLifeIsValid ? undefined : shelfLifeErrorId}
                          className={`${inputClass} aria-invalid:border-destructive`}
                          value={row.shelf_life_input}
                          onChange={(event) => updateRow(row.id, { shelf_life_input: event.target.value })}
                        />
                        {!shelfLifeIsValid && (
                          <p id={shelfLifeErrorId} className="mt-1 text-xs text-destructive">
                            Enter whole days (1 to {MAX_SHELF_LIFE_DAYS}).
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            size="icon-sm"
                            aria-label={`Decrease quantity for row ${n}`}
                            disabled={row.quantity <= 1}
                            onClick={() => updateRow(row.id, { quantity: row.quantity - 1 })}
                          >
                            −
                          </Button>
                          <span aria-label={`Quantity for row ${n}`} className="w-7 text-center tabular-nums">
                            {row.quantity}
                          </span>
                          <Button
                            variant="outline"
                            size="icon-sm"
                            aria-label={`Increase quantity for row ${n}`}
                            disabled={row.quantity >= MAX_QUANTITY}
                            onClick={() => updateRow(row.id, { quantity: row.quantity + 1 })}
                          >
                            +
                          </Button>
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <Button variant="destructive" size="sm" aria-label={`Remove row ${n}`} onClick={() => removeRow(row.id)}>
                          Remove
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </fieldset>
        </div>
      )}

      {reviewRows.length > 0 && (
        <div className="mt-4 flex flex-col items-end gap-2">
          {blocker && <p className="text-sm text-muted-foreground">{blocker}</p>}
          {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
          <Button disabled={blocker !== null || isSaving} onClick={handleSave}>
            {isSaving ? 'Saving…' : 'Save all'}
          </Button>
        </div>
      )}
    </main>
  )
}
