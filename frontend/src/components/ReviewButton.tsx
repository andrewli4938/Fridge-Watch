import type { ScannedRow } from './ScanSessionList'

export interface ReviewButtonProps {
  rows: ScannedRow[]
  onReview: () => void
  className?: string
}

export function ReviewButton({ rows, onReview, className = '' }: ReviewButtonProps) {
  const count = rows.length
  const isDisabled = count === 0

  return (
    <button
      type="button"
      onClick={onReview}
      disabled={isDisabled}
      aria-disabled={isDisabled}
      className={`w-full flex items-center justify-center gap-2 rounded-xl py-3 px-4 font-semibold text-sm transition-colors shadow-sm ${
        isDisabled
          ? 'bg-muted text-muted-foreground cursor-not-allowed opacity-60'
          : 'bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer active:scale-[0.99]'
      } ${className}`}
    >
      <span>Review</span>
      {count > 0 && (
        <span className="inline-flex items-center justify-center rounded-full bg-primary-foreground/20 px-2 py-0.5 text-xs font-bold text-primary-foreground">
          {count}
        </span>
      )}
    </button>
  )
}
