import { useState, type FormEvent } from 'react'

export interface ManualBarcodeEntryProps {
  onSubmit?: (barcode: string) => void
  onScan?: (barcode: string) => void
  disabled?: boolean
}

export function ManualBarcodeEntry({ onSubmit, onScan, disabled = false }: ManualBarcodeEntryProps) {
  const [barcode, setBarcode] = useState('')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = barcode.trim()

    if (!trimmed || !/^\d+$/.test(trimmed)) {
      setError('Please enter a numeric barcode')
      return
    }

    setError(null)
    const callback = onSubmit ?? onScan
    callback?.(trimmed)
    setBarcode('')
  }

  const handleChange = (value: string) => {
    setBarcode(value)
    if (error) {
      setError(null)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full space-y-2">
      <div className="flex gap-2">
        <input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={barcode}
          onChange={(e) => handleChange(e.target.value)}
          placeholder="Enter barcode number"
          aria-label="Enter barcode number"
          disabled={disabled}
          className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={disabled}
          aria-label="Submit barcode"
          className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
        >
          Submit
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
    </form>
  )
}
