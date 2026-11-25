import { useId, useRef, useState } from 'react'

import { UnauthorizedError, markItemOpened } from '@/api'
import { Button } from '@/components/ui/Button'
import type { FoodItem } from '@/types/foodItem'

interface MarkAsOpenedButtonProps {
  item: FoodItem
  token?: string
  // Aborted when the user signs out; a cancelled request changes nothing.
  signal?: AbortSignal
  isPreview?: boolean
  onUpdated: (item: FoodItem) => void
  // Called instead of showing an error when the server refuses the sign-in token.
  onUnauthorized: () => void
}

export function MarkAsOpenedButton({ item, token, signal, isPreview = false, onUpdated, onUnauthorized }: MarkAsOpenedButtonProps) {
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const requestPending = useRef(false)
  const messageId = useId()

  async function handleClick() {
    if (isPreview || requestPending.current) return
    requestPending.current = true
    setIsSaving(true)
    setError(null)
    try {
      const updated = await markItemOpened(item.id, { token, signal })
      if (signal?.aborted) return
      onUpdated(updated)
    } catch (cause) {
      if (signal?.aborted) return
      if (cause instanceof UnauthorizedError) return onUnauthorized()
      setError(cause instanceof Error ? cause.message : 'Could not mark this item as opened. Please try again.')
    } finally {
      requestPending.current = false
      setIsSaving(false)
    }
  }

  return (
    <div className="min-w-0">
      <Button
        variant="outline"
        size="sm"
        className="h-auto min-h-9 whitespace-normal text-left"
        aria-label={`Mark as opened: ${item.name}`}
        aria-describedby={isPreview || error ? messageId : undefined}
        disabled={isPreview || isSaving}
        onClick={handleClick}
      >
        {isSaving ? 'Saving…' : 'Mark as opened'}
      </Button>
      {isPreview && <p id={messageId} className="mt-1 text-xs text-muted-foreground">A backend connection is required.</p>}
      {error && <p id={messageId} role="alert" className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  )
}
