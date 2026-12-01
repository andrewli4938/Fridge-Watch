import { useState, useRef, useEffect } from 'react'
import { type StorageLocation } from './LocationPicker'
import type { CustomCategory } from '@/types/foodItem'

export interface ScannedRow {
  id: string
  barcode: string | null
  name: string
  food_type: string | null
  category: StorageLocation
  category_id?: number | null
  loading?: boolean
  error?: string | null
}

export interface ScanSessionListProps {
  rows: ScannedRow[]
  categories?: CustomCategory[]
  onRemove: (id: string) => void
  onNameChange: (id: string, name: string) => void
  onAddBlank: () => void
  className?: string
}

interface ScanRowItemProps {
  row: ScannedRow
  categories: CustomCategory[]
  onRemove: (id: string) => void
  onNameChange: (id: string, name: string) => void
}

function ScanRowItem({ row, categories, onRemove, onNameChange }: ScanRowItemProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [isInputMode] = useState(() => row.name === '')

  useEffect(() => {
    if (isInputMode && !row.loading) {
      inputRef.current?.focus()
    }
  }, [isInputMode, row.loading])

  const setInputRef = (el: HTMLInputElement | null) => {
    inputRef.current = el
    if (el && isInputMode && !row.loading) {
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
              autoFocus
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
            {(row.category_id != null ? categories.find((cat) => cat.id === row.category_id)?.name : null) ?? row.category}
          </span>
        </div>
      </div>

      <button
        type="button"
        aria-label="Remove item"
        onClick={() => onRemove(row.id)}
        className="shrink-0 rounded-md px-2 py-1 text-xs font-medium text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
      >
        Remove
      </button>
    </li>
  )
}

export function ScanSessionList({
  rows,
  categories = [],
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
              categories={categories}
              onRemove={onRemove}
              onNameChange={onNameChange}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
