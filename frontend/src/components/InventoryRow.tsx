import { useId, useState, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

import { StatusBadge } from '@/components/StatusBadge'
import { Button } from '@/components/ui/Button'
import { formatDate } from '@/lib/formatDate'
import type { FoodItem } from '@/types/foodItem'

interface InventoryRowProps {
  item: FoodItem
  renderItemAction?: (item: FoodItem) => ReactNode
}

export function InventoryRow({ item, renderItemAction }: InventoryRowProps) {
  const [isExpanded, setIsExpanded] = useState(false)
  const detailsId = useId()
  const fields = [
    { label: 'Printed expiration date', value: formatDate(item.printed_expiration_date) },
    { label: 'Opened date', value: formatDate(item.opened_date) },
    { label: 'Shelf life', value: item.shelf_life_days == null ? 'Not set' : `${item.shelf_life_days} ${item.shelf_life_days === 1 ? 'day' : 'days'}` },
    { label: 'Effective expiration date', value: item.effective_expiration_date ? formatDate(item.effective_expiration_date) : 'No date' },
  ]

  return (
    <>
      <tr className="transition-colors hover:bg-muted/30">
        <th scope="row" className="px-4 py-5 font-normal sm:px-6">
          <Button
            variant="ghost"
            className="mb-2 h-auto w-full justify-start gap-2 whitespace-normal p-0 text-left text-base font-normal hover:bg-transparent sm:text-lg"
            aria-expanded={isExpanded}
            aria-controls={detailsId}
            onClick={() => setIsExpanded((value) => !value)}
          >
            <span className="min-w-0 break-words">{item.name}</span>
            <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none ${isExpanded ? 'rotate-180' : ''}`} />
          </Button>
          <StatusBadge status={item.status} />
        </th>
        <td className={`px-4 py-5 text-right text-xs tabular-nums sm:px-6 sm:text-base ${item.status === 'expired' ? 'text-red-800' : item.status === 'expiring_soon' ? 'text-amber-900' : 'text-muted-foreground'}`}>
          {item.effective_expiration_date ? <time dateTime={item.effective_expiration_date}>{formatDate(item.effective_expiration_date)}</time> : 'No date'}
        </td>
        {renderItemAction && <td className="pr-3">{renderItemAction(item)}</td>}
      </tr>
      <tr id={detailsId} hidden={!isExpanded}>
        <td colSpan={renderItemAction ? 3 : 2} className="bg-muted/30 px-4 py-5 sm:px-6">
          <dl aria-label={`${item.name} details`} className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
            {fields.map(({ label, value }) => (
              <div key={label}>
                <dt className="mb-1 text-xs text-muted-foreground">{label}</dt>
                <dd className="text-sm">{value}</dd>
              </div>
            ))}
          </dl>
        </td>
      </tr>
    </>
  )
}
