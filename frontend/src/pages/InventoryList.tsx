import type { ReactNode } from 'react'
import { useState } from 'react'

import { AddFoodDialog } from '@/components/AddFoodDialog'
import { AddFoodChoiceDialog } from '@/components/AddFoodChoiceDialog'
import { CategorySection } from '@/components/CategorySection'
import { InventoryWarnings } from '@/components/InventoryWarnings'
import { Button } from '@/components/ui/Button'
import type { FoodItem, NewFoodItem } from '@/types/foodItem'
import { ScannerPage } from '@/pages/ScannerPage'

function partitionItemsByCategory(items: FoodItem[]): {
  fridge: FoodItem[]
  freezer: FoodItem[]
  unknown: FoodItem[]
} {
  const fridge: FoodItem[] = []
  const freezer: FoodItem[] = []
  const unknown: FoodItem[] = []

  for (const item of items) {
    const category = item.category?.toLowerCase()
    if (category === 'fridge') {
      fridge.push(item)
    } else if (category === 'freezer') {
      freezer.push(item)
    } else {
      unknown.push(item)
    }
  }

  return { fridge, freezer, unknown }
}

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
  const [entryView, setEntryView] = useState<'inventory' | 'choice' | 'manual' | 'scanner'>('inventory')

  const { fridge, freezer, unknown } = partitionItemsByCategory(items)

  if (entryView === 'scanner') {
    return (
      <main>
        <div className="mx-auto max-w-md px-4 pt-6">
          <Button variant="outline" onClick={() => setEntryView('inventory')}>Back to inventory</Button>
        </div>
        <ScannerPage />
      </main>
    )
  }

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

        {isLoading ? (
          <div className="overflow-hidden rounded-xl border bg-card">
            <p role="status" className="px-6 py-16 text-center text-sm text-muted-foreground">Loading your food…</p>
          </div>
        ) : error ? (
          <div className="space-y-4 overflow-hidden rounded-xl border bg-card px-6 py-12 text-center">
            <p role="alert" className="text-sm">{error}</p>
            {onRetry && <Button variant="outline" onClick={onRetry}>Try again</Button>}
          </div>
        ) : (
          <div>
            <CategorySection
              categoryKey="fridge"
              title="Fridge"
              items={fridge}
              renderItemAction={renderItemAction}
            />
            <CategorySection
              categoryKey="freezer"
              title="Freezer"
              items={freezer}
              renderItemAction={renderItemAction}
            />
            <CategorySection
              categoryKey="unknown"
              title="Unknown"
              items={unknown}
              renderItemAction={renderItemAction}
            />
          </div>
        )}
      </section>

      <Button className="mt-6 h-12 w-full text-base" onClick={() => setEntryView('choice')} disabled={!onAddFood}>
        Add food
      </Button>
      {!onAddFood && <p className="mt-3 text-center text-xs text-muted-foreground">Food entry is not available yet.</p>}
      {entryView === 'choice' && (
        <AddFoodChoiceDialog
          onClose={() => setEntryView('inventory')}
          onManual={() => setEntryView('manual')}
          onScan={() => setEntryView('scanner')}
        />
      )}
      {entryView === 'manual' && onAddFood && (
        <AddFoodDialog
          onClose={() => setEntryView('inventory')}
          onSubmit={onAddFood}
        />
      )}
    </main>
  )
}
