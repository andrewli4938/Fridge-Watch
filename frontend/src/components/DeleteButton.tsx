import { Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/Button'

interface DeleteButtonProps {
  itemId: number
  onDeleted: (itemId: number) => void
}

export function DeleteButton({ itemId, onDeleted }: DeleteButtonProps) {
  return (
    <Button variant="ghost" size="icon" aria-label="Delete">
      <Trash2 aria-hidden="true" />
    </Button>
  )
}

