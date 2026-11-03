import { ChevronDown } from 'lucide-react'

import { StatusBadge } from '@/components/StatusBadge'
import { formatDate } from '@/lib/formatDate'
import type { FoodItem } from '@/types/foodItem'

interface InventoryWarningsProps {
  items: FoodItem[]
}

export function InventoryWarnings({ items }: InventoryWarningsProps) {
  const warnings = items.filter((item) => item.status === 'expiring_soon' || item.status === 'expired')
  const expiringCount = warnings.filter((item) => item.status === 'expiring_soon').length
  const expiredCount = warnings.length - expiringCount
  const summary = [
    expiringCount > 0 ? `${expiringCount} ${expiringCount === 1 ? 'item' : 'items'} expiring soon` : '',
    expiredCount > 0 ? `${expiredCount} ${expiredCount === 1 ? 'item' : 'items'} expired` : '',
  ].filter(Boolean).join(', ')

  if (warnings.length === 0) {
    return <p className="rounded-xl border bg-muted/40 px-5 py-5 text-sm">No expiring or expired food.</p>
  }

  return (
    <details className="group overflow-hidden rounded-xl border bg-muted/40">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 font-medium outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        <span>{summary}</span>
        <ChevronDown aria-hidden="true" className="size-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <ul className="divide-y border-t bg-background">
        {warnings.map((item) => (
          <li key={item.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="min-w-0 flex-1">
              <p className="mb-2 break-words text-sm font-medium">{item.name}</p>
              <StatusBadge status={item.status} />
            </div>
            <span className="text-sm text-muted-foreground">{formatDate(item.effective_expiration_date)}</span>
          </li>
        ))}
      </ul>
    </details>
  )
}
