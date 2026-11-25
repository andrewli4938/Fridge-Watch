import { useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'

import { UnauthorizedError, deleteItem } from '@/api'
import { Button } from '@/components/ui/Button'

interface DeleteButtonProps {
  itemId: number
  token?: string
  // Aborted when the user signs out; a cancelled request changes nothing.
  signal?: AbortSignal
  onDeleted: (itemId: number) => void
  // Called instead of showing an error when the server refuses the sign-in token.
  onUnauthorized: () => void
}

export function DeleteButton({ itemId, token, signal, onDeleted, onUnauthorized }: DeleteButtonProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const isDeletingRef = useRef(false)

  const handleClick = async () => {
    if (isDeletingRef.current) return

    setError(null)
    isDeletingRef.current = true
    setIsDeleting(true)

    try {
      await deleteItem(itemId, { token, signal })
      if (signal?.aborted) return
      onDeleted(itemId)
    } catch (cause) {
      if (signal?.aborted) return
      if (cause instanceof UnauthorizedError) return onUnauthorized()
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

