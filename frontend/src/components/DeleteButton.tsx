import { useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/Button'

interface DeleteButtonProps {
  itemId: number
  onDeleted: (itemId: number) => void
}

export function DeleteButton({ itemId, onDeleted }: DeleteButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isDeletingRef = useRef(false)

  const handleClick = async () => {
    if (isDeletingRef.current) return

    setError(null)

    const baseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
    if (!baseUrl) {
      setError('Could not delete item. Try again.')
      return
    }

    isDeletingRef.current = true
    setIsDeleting(true)

    try {
      const response = await fetch(`${baseUrl}/items/${itemId}`, {
        method: 'DELETE',
      })
      if (!response.ok) {
        setError('Could not delete item. Try again.')
        return
      }
      onDeleted(itemId)
    } catch {
      setError('Could not delete item. Try again.')
    } finally {
      setIsDeleting(false)
      isDeletingRef.current = false
    }
  }

  return (
    <div>
      <Button
        variant="ghost"
        size="icon"
        aria-label="Delete"
        disabled={isDeleting}
        onClick={handleClick}
      >
        <Trash2 aria-hidden="true" />
      </Button>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  )
}

