import type { ReactNode } from 'react'
import { useState } from 'react'

import { AddFoodDialog } from '@/components/AddFoodDialog'
import { InventoryRow } from '@/components/InventoryRow'
import { InventoryWarnings } from '@/components/InventoryWarnings'
import { Button } from '@/components/ui/Button'
import type { FoodItem, NewFoodItem } from '@/types/foodItem'

interface InventoryListProps {
  items: FoodItem[]
  isLoading?: boolean
  error?: string | null
  isPreview?: boolean
  onRetry?: () => void
  onAddFood?: (item: NewFoodItem) => Promise<void>
  banner?: ReactNode
  renderItemAction?: (item: FoodItem) => ReactNode
}

export function InventoryList({
  items, isLoading = false, error = null, isPreview = false,
  onRetry, onAddFood, banner, renderItemAction,
}: InventoryListProps) {
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8 sm:py-16">
      <header className="mb-10 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">My refrigerator</h1>
        {isPreview && <span className="text-xs text-muted-foreground">Preview data</span>}
      </header>

      {!isLoading && !error && <div className="mb-8">{banner ?? <InventoryWarnings items={items} />}</div>}

      <section aria-labelledby="inventory-heading" aria-busy={isLoading}>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 id="inventory-heading" className="text-base font-medium sm:text-lg">Food in refrigerator</h2>
          {!isLoading && !error && (
            <span className="text-sm text-muted-foreground" role="status">
              {items.length} {items.length === 1 ? 'item' : 'items'}
            </span>
          )}
        </div>

        <div className="overflow-hidden rounded-xl border bg-card">
          {isLoading ? (
            <p role="status" className="px-6 py-16 text-center text-sm text-muted-foreground">Loading your food…</p>
          ) : error ? (
            <div className="space-y-4 px-6 py-12 text-center">
              <p role="alert" className="text-sm">{error}</p>
              {onRetry && <Button variant="outline" onClick={onRetry}>Try again</Button>}
            </div>
          ) : items.length === 0 ? (
            <p className="px-6 py-16 text-center text-sm text-muted-foreground">No food in your refrigerator yet.</p>
          ) : (
            <table className="w-full table-fixed text-left">
              <caption className="sr-only">Refrigerator inventory with expiration dates and status labels</caption>
              <thead className="border-b bg-muted/40 text-xs text-muted-foreground sm:text-sm">
                <tr>
                  <th scope="col" className="w-[54%] px-4 py-4 font-medium sm:px-6">Food</th>
                  <th scope="col" className="px-4 py-4 text-right font-medium sm:px-6">Expiration date</th>
                  {renderItemAction && <th scope="col" className="w-14"><span className="sr-only">Actions</span></th>}
                </tr>
              </thead>
              <tbody className="divide-y">
                {items.map((item) => (
                  <InventoryRow key={item.id} item={item} renderItemAction={renderItemAction} />
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <Button className="mt-6 h-12 w-full text-base" onClick={() => setIsAddDialogOpen(true)} disabled={!onAddFood}>
        Add food
      </Button>
      {!onAddFood && <p className="mt-3 text-center text-xs text-muted-foreground">Food entry is not available yet.</p>}
      {isAddDialogOpen && onAddFood && (
        <AddFoodDialog
          onClose={() => setIsAddDialogOpen(false)}
          onSubmit={onAddFood}
        />
      )}
    </main>
  )
}
