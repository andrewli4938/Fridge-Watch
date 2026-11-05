import { Badge } from '@/components/ui/Badge'
import type { FoodStatus } from '@/types/foodItem'

interface StatusBadgeProps {
  status: FoodStatus
}

const statusStyles: Record<FoodStatus, { label: string; className: string }> = {
  fresh: { label: 'Fresh', className: 'border-emerald-200 bg-emerald-50 text-emerald-800' },
  expiring_soon: { label: 'Expiring soon', className: 'border-amber-200 bg-amber-50 text-amber-900' },
  expired: { label: 'Expired', className: 'border-red-200 bg-red-50 text-red-800' },
  unknown: { label: 'Unknown', className: 'border-border bg-muted text-muted-foreground' },
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const { label, className } = statusStyles[status]
  return <Badge variant="outline" className={className}>{label}</Badge>
}
