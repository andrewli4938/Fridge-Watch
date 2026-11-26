interface AddToHomeScreenHintProps {
  visible: boolean
}

export function AddToHomeScreenHint({ visible }: AddToHomeScreenHintProps) {
  if (!visible) return null

  return (
    <aside
      aria-label="Add FridgeWatch to your Home Screen"
      className="mx-auto mt-4 w-full max-w-3xl px-5 sm:px-8"
      role="note"
    >
      <div className="rounded-xl border bg-accent/50 px-4 py-3 text-sm text-foreground">
        <p className="font-semibold">Add FridgeWatch to your Home Screen</p>
        <p className="mt-1 text-muted-foreground">
          In Safari, tap Share, then choose “Add to Home Screen.”
        </p>
      </div>
    </aside>
  )
}
