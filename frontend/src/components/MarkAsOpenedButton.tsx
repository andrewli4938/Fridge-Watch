import { useId, useRef, useState } from 'react'

import { markItemOpened } from '@/api'
import { Button } from '@/components/ui/Button'
import type { FoodItem } from '@/types/foodItem'

interface MarkAsOpenedButtonProps {
  item: FoodItem
  token?: string
  isPreview?: boolean
  onUpdated: (item: FoodItem) => void
}

export function MarkAsOpenedButton({ item, token, isPreview = false, onUpdated }: MarkAsOpenedButtonProps) {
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
      onUpdated(await markItemOpened(item.id, { token }))
    } catch (cause) {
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
