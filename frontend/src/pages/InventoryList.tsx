import type { ReactNode } from 'react'

import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/Button'
import type { FoodItem } from '@/types/foodItem'

interface InventoryListProps {
  items: FoodItem[]
  isLoading?: boolean
  error?: string | null
  isPreview?: boolean
  onRetry?: () => void
  onAddFood?: () => void
  banner?: ReactNode
  renderItemAction?: (item: FoodItem) => ReactNode
}

function formatExpiration(date: string | null): string {
  if (!date) return 'Not set'
  // Contract dates have no time zone. UTC prevents a date shifting back a day.
  const parsedDate = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(parsedDate.getTime())) return 'Not set'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  }).format(parsedDate)
}

export function InventoryList({
  items, isLoading = false, error = null, isPreview = false,
  onRetry, onAddFood, banner, renderItemAction,
}: InventoryListProps) {
  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-10 sm:px-8 sm:py-16">
      <header className="mb-10 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">My refrigerator</h1>
        {isPreview && <span className="text-xs text-muted-foreground">Preview data</span>}
      </header>

      {banner && <div className="mb-8">{banner}</div>}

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
                  <tr key={item.id} className="transition-colors hover:bg-muted/30">
                    <th scope="row" className="px-4 py-5 font-normal sm:px-6">
                      <div className="mb-2 break-words text-base sm:text-lg">{item.name}</div>
                      <StatusBadge status={item.status} />
                    </th>
                    <td className={`px-4 py-5 text-right text-xs tabular-nums sm:px-6 sm:text-base ${item.status === 'expired' ? 'text-red-800' : item.status === 'expiring_soon' ? 'text-amber-900' : 'text-muted-foreground'}`}>
                      {item.effective_expiration_date ? (
                        <time dateTime={item.effective_expiration_date}>{formatExpiration(item.effective_expiration_date)}</time>
                      ) : 'Not set'}
                    </td>
                    {renderItemAction && <td className="pr-3">{renderItemAction(item)}</td>}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <Button className="mt-6 h-12 w-full text-base" onClick={onAddFood} disabled={!onAddFood}>
        Add food
      </Button>
      {!onAddFood && <p className="mt-3 text-center text-xs text-muted-foreground">Food entry is not available yet.</p>}
    </main>
  )
}
