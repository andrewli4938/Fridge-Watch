import { Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/Button'

interface DeleteButtonProps {
  itemId: number
  onDeleted: (itemId: number) => void
}

export function DeleteButton({ itemId, onDeleted }: DeleteButtonProps) {
  const handleClick = async () => {
    const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
    if (!baseUrl) return

    try {
      const response = await fetch(`${baseUrl}/items/${itemId}`, {
        method: 'DELETE',
      })
      if (response.ok) {
        onDeleted(itemId)
      }
    } catch {
      // Do nothing for now
    }
  }

  return (
    <Button variant="ghost" size="icon" aria-label="Delete" onClick={handleClick}>
      <Trash2 aria-hidden="true" />
    </Button>
  )
}

