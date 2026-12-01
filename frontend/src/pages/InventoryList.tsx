import type { FormEvent, ReactNode } from 'react'
import { Fragment, useState } from 'react'

import { AddFoodDialog } from '@/components/AddFoodDialog'
import { AddFoodChoiceDialog } from '@/components/AddFoodChoiceDialog'
import { CategorySection } from '@/components/CategorySection'
import { InventoryWarnings } from '@/components/InventoryWarnings'
import { Button } from '@/components/ui/Button'
import { formatParentLabel } from '@/lib/locationOptions'
import type { CustomCategory, FoodCategory, FoodItem, NewFoodItem } from '@/types/foodItem'

function partitionItemsByCategory(
  items: FoodItem[],
  categories: CustomCategory[],
): {
  fridge: FoodItem[]
  freezer: FoodItem[]
  custom: Map<number, FoodItem[]>
} {
  const fridge: FoodItem[] = []
  const freezer: FoodItem[] = []
  const custom = new Map<number, FoodItem[]>()
  for (const cat of categories) {
    custom.set(cat.id, [])
  }

  for (const item of items) {
    if (item.category_id != null && custom.has(item.category_id)) {
      custom.get(item.category_id)!.push(item)
      continue
    }
    const category = item.category?.toLowerCase()
    if (category === 'freezer') {
      freezer.push(item)
    } else {
      fridge.push(item)
    }
  }

  return { fridge, freezer, custom }
}

interface InventoryListProps {
  items: FoodItem[]
  categories?: CustomCategory[]
  userName?: string | null
  isLoading?: boolean
  error?: string | null
  isPreview?: boolean
  onRetry?: () => void
  onScanFood?: () => void
  onAddFood?: (item: NewFoodItem) => Promise<void>
  onCreateCategory?: (name: string, parent: FoodCategory) => Promise<void>
  onDeleteCategory?: (categoryId: number) => Promise<void>
  banner?: ReactNode
  renderItemAction?: (item: FoodItem) => ReactNode
}

export function InventoryList({
  items, categories = [], userName = null, isLoading = false, error = null, isPreview = false,
  onRetry, onAddFood, onScanFood, onCreateCategory, onDeleteCategory, banner, renderItemAction,
}: InventoryListProps) {
  const [entryView, setEntryView] = useState<'inventory' | 'choice' | 'manual'>('inventory')
  const [showNewCategoryForm, setShowNewCategoryForm] = useState(false)
  const [categoryName, setCategoryName] = useState('')
  const [categoryParent, setCategoryParent] = useState<FoodCategory>('fridge')
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const [isSavingCategory, setIsSavingCategory] = useState(false)

  const { fridge, freezer, custom } = partitionItemsByCategory(items, categories)

  async function handleCreateCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!onCreateCategory) return
    const trimmed = categoryName.trim()
    if (!trimmed) {
      setCategoryError('Category name is required.')
      return
    }
    setCategoryError(null)
    setIsSavingCategory(true)
    try {
      await onCreateCategory(trimmed, categoryParent)
      setCategoryName('')
      setCategoryParent('fridge')
      setShowNewCategoryForm(false)
    } catch (cause) {
      setCategoryError(cause instanceof Error ? cause.message : 'Could not create category.')
    } finally {
      setIsSavingCategory(false)
    }
  }

  async function handleDeleteCategory(categoryId: number) {
    if (!onDeleteCategory) return
    setCategoryError(null)
    try {
      await onDeleteCategory(categoryId)
    } catch (cause) {
      setCategoryError(cause instanceof Error ? cause.message : 'Could not delete category.')
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8 sm:py-16">
      <header className="mb-10 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {userName ? `Welcome back, ${userName}` : 'Welcome back!'}
        </h1>
        {isPreview && <span className="text-xs text-muted-foreground">Preview data</span>}
      </header>

      {!isLoading && !error && <div className="mb-8">{banner ?? <InventoryWarnings items={items} />}</div>}

      <section aria-labelledby="inventory-heading" aria-busy={isLoading}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <h2 id="inventory-heading" className="text-base font-medium sm:text-lg">Food in refrigerator</h2>
          <div className="flex items-center gap-3">
            {!isLoading && !error && (
              <span className="text-sm text-muted-foreground" role="status">
                {items.length} {items.length === 1 ? 'item' : 'items'}
              </span>
            )}
            {onCreateCategory && !isLoading && !error && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setCategoryError(null)
                  setShowNewCategoryForm((open) => !open)
                }}
              >
                New category
              </Button>
            )}
          </div>
        </div>

        {showNewCategoryForm && onCreateCategory && (
          <form onSubmit={handleCreateCategory} className="mb-6 space-y-3 rounded-xl border bg-card p-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="category-name-input" className="block text-sm font-medium">
                  Category name
                </label>
                <input
                  id="category-name-input"
                  type="text"
                  value={categoryName}
                  onChange={(event) => setCategoryName(event.target.value)}
                  disabled={isSavingCategory}
                  placeholder="e.g. Cheese drawer"
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="category-parent-select" className="block text-sm font-medium">
                  Parent location
                </label>
                <select
                  id="category-parent-select"
                  value={categoryParent}
                  onChange={(event) => setCategoryParent(event.target.value as FoodCategory)}
                  disabled={isSavingCategory}
                  className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  <option value="fridge">Fridge</option>
                  <option value="freezer">Freezer</option>
                </select>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" size="sm" disabled={isSavingCategory}>
                Create category
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={isSavingCategory}
                onClick={() => {
                  setShowNewCategoryForm(false)
                  setCategoryError(null)
                }}
              >
                Cancel
              </Button>
            </div>
          </form>
        )}

        {categoryError && (
          <p role="alert" className="mb-4 text-sm text-destructive">{categoryError}</p>
        )}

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
            {[
              { key: 'fridge' as const, title: 'Fridge', items: fridge },
              { key: 'freezer' as const, title: 'Freezer', items: freezer },
            ].map((group) => (
              <Fragment key={group.key}>
                <CategorySection
                  categoryKey={group.key}
                  title={group.title}
                  items={group.items}
                  renderItemAction={renderItemAction}
                />
                {categories
                  .filter((cat) => cat.parent === group.key)
                  .sort((a, b) => a.id - b.id)
                  .map((cat) => (
                    <CategorySection
                      key={cat.id}
                      categoryKey={`custom-${cat.id}`}
                      title={cat.name}
                      parentLabel={formatParentLabel(cat.parent)}
                      items={custom.get(cat.id) ?? []}
                      renderItemAction={renderItemAction}
                      onDeleteCategory={onDeleteCategory ? () => handleDeleteCategory(cat.id) : undefined}
                    />
                  ))}
              </Fragment>
            ))}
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
          onScan={() => {
            setEntryView('inventory')
            onScanFood?.()
          }}
        />
      )}
      {entryView === 'manual' && onAddFood && (
        <AddFoodDialog
          categories={categories}
          onClose={() => setEntryView('inventory')}
          onSubmit={onAddFood}
        />
      )}
    </main>
  )
}
