import { useRef } from 'react'
import { type StorageLocation } from './LocationPicker'

export interface ScannedRow {
  id: string
  barcode: string | null
  name: string
  food_type: string | null
  category: StorageLocation
  loading?: boolean
  error?: string | null
}

export interface ScanSessionListProps {
  rows: ScannedRow[]
  onRemove: (id: string) => void
  onNameChange: (id: string, name: string) => void
  onAddBlank: () => void
  className?: string
}

interface ScanRowItemProps {
  row: ScannedRow
  onRemove: (id: string) => void
  onNameChange: (id: string, name: string) => void
}

function ScanRowItem({ row, onRemove, onNameChange }: ScanRowItemProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const isInputMode = row.name === ''
  const hasFocusedRef = useRef(false)

  const setInputRef = (el: HTMLInputElement | null) => {
    inputRef.current = el
    if (el && isInputMode && !row.loading && !hasFocusedRef.current) {
      hasFocusedRef.current = true
      el.focus()
    }
  }

  return (
    <li className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card p-3 shadow-sm">
      <div className="flex-1 min-w-0 space-y-1">
        {row.loading ? (
          <span className="text-sm text-muted-foreground animate-pulse">
            Looking up product...
          </span>
        ) : isInputMode ? (
          <div>
            <span className="sr-only">{row.name}</span>
            <input
              ref={setInputRef}
              type="text"
              aria-label="Product name"
              placeholder="Enter product name..."
              value={row.name}
              onChange={(e) => onNameChange(row.id, e.target.value)}
              className="flex h-8 w-full rounded-md border border-input bg-background px-2.5 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
          </div>
        ) : (
          <div className="font-medium text-foreground text-sm truncate">
            {row.name}
          </div>
        )}

        {row.error && (
          <p className="text-xs text-destructive font-medium" role="alert">
            {row.error}
          </p>
        )}

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {row.barcode && <span className="font-mono">{row.barcode}</span>}
          <span className="capitalize rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium">
            {row.category}
          </span>
        </div>
      </div>

      <button
        type="button"
        aria-label="Remove item"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur()
          }
          onRemove(row.id)
        }}
        className="shrink-0 rounded-md bg-destructive text-destructive-foreground px-3 py-1.5 text-xs font-semibold shadow-sm hover:bg-destructive/90 active:scale-95 transition-all"
      >
        Remove
      </button>
    </li>
  )
}

export function ScanSessionList({
  rows,
  onRemove,
  onNameChange,
  onAddBlank,
  className = '',
}: ScanSessionListProps) {
  return (
    <div
      data-testid="scan-session-list"
      className={`space-y-3 ${className}`.trim()}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-tight text-foreground">
          Scanned Items ({rows.length})
        </h2>
        <button
          type="button"
          onClick={onAddBlank}
          className="rounded-md border border-input bg-background px-2.5 py-1 text-xs font-medium text-foreground shadow-sm hover:bg-accent hover:text-accent-foreground transition-colors"
        >
          Add item manually
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="text-xs text-muted-foreground py-2 text-center">
          No items scanned yet.
        </p>
      ) : (
        <ul className="space-y-2">
          {rows.map((row) => (
            <ScanRowItem
              key={row.id}
              row={row}
              onRemove={onRemove}
              onNameChange={onNameChange}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
