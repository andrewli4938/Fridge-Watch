import { useId, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

import { InventoryRow } from '@/components/InventoryRow'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import type { FoodCategory, FoodItem } from '@/types/foodItem'

export type { FoodCategory }

export interface CategorySectionProps {
  categoryKey: string
  title: string
  items: FoodItem[]
  parentLabel?: string
  onDeleteCategory?: () => void
  renderItemAction?: (item: FoodItem) => ReactNode
  defaultOpen?: boolean
}

export function CategorySection({
  title,
  items,
  parentLabel,
  onDeleteCategory,
  renderItemAction,
  defaultOpen = true,
}: CategorySectionProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen)
  const contentId = useId()
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className="mb-6 overflow-hidden rounded-xl border bg-card">
      <div className="flex items-center justify-between border-b bg-muted/20 px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <h3 id={headingId} className="text-base font-semibold sm:text-lg">
            {title}
          </h3>
          {parentLabel && (
            <Badge variant="outline" className="text-xs">
              {parentLabel}
            </Badge>
          )}
          <Badge variant="secondary" className="text-xs">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </Badge>
        </div>
        <div className="flex items-center gap-1">
          {onDeleteCategory && (
            <Button
              variant="ghost"
              size="sm"
              aria-label={`Delete ${title} category`}
              onClick={onDeleteCategory}
              className="text-xs text-destructive hover:text-destructive sm:text-sm"
            >
              Delete
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            aria-expanded={isOpen}
            aria-controls={contentId}
            aria-label={`Toggle ${title} category`}
            onClick={() => setIsOpen((prev) => !prev)}
            className="gap-1 text-xs text-muted-foreground hover:text-foreground sm:text-sm"
          >
            <span>{isOpen ? 'Collapse' : 'Expand'}</span>
            <ChevronDown
              aria-hidden="true"
              className={`size-4 transition-transform motion-reduce:transition-none ${isOpen ? 'rotate-180' : ''}`}
            />
          </Button>
        </div>
      </div>

      <div id={contentId} hidden={!isOpen}>
        {items.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-muted-foreground">
            No food in {title}.
          </p>
        ) : (
          <table className="w-full table-fixed text-left">
            <caption className="sr-only">{title} inventory with expiration dates and status labels</caption>
            <thead className="border-b bg-muted/40 text-xs text-muted-foreground sm:text-sm">
              <tr>
                <th scope="col" className="w-[54%] px-4 py-4 font-medium sm:px-6">Food</th>
                <th scope="col" className="px-4 py-4 text-right font-medium sm:px-6">Expiration date</th>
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
  )
}
