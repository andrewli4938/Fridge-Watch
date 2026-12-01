import { X } from 'lucide-react'

interface AddToHomeScreenHintProps {
  visible: boolean
  onDismiss?: () => void
}

export function AddToHomeScreenHint({ visible, onDismiss }: AddToHomeScreenHintProps) {
  if (!visible) return null

  return (
    <aside
      aria-label="Add FridgeWatch to your Home Screen"
      className="mx-auto mt-4 w-full max-w-3xl px-5 sm:px-8"
      role="note"
    >
      <div className="flex items-start justify-between gap-3 rounded-xl border bg-accent/50 px-4 py-3 text-sm text-foreground">
        <div>
          <p className="font-semibold">Add FridgeWatch to your Home Screen</p>
          <p className="mt-1 text-muted-foreground">
            In Safari, tap Share, then choose “Add to Home Screen.”
          </p>
        </div>
        {onDismiss && (
          <button
            type="button"
            aria-label="Dismiss home screen banner"
            onClick={onDismiss}
            className="-mr-1 -mt-1 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
    </aside>
  )
}
