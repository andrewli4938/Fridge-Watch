import { useState, useCallback } from 'react'
import { LocationPicker, type StorageLocation } from '@/components/LocationPicker'
import { ScanSessionList, type ScannedRow } from '@/components/ScanSessionList'
import { getProduct } from '@/services/productApi'

export interface ScannerPageProps {
  onScan?: (barcode: string) => void
}

export function ScannerPage({ onScan }: ScannerPageProps) {
  const [currentLocation, setCurrentLocation] = useState<StorageLocation>('unknown')
  const [rows, setRows] = useState<ScannedRow[]>([])
  const [manualBarcode, setManualBarcode] = useState('')

  const handleBarcode = useCallback(
    async (barcode: string) => {
      const trimmed = barcode.trim()
      if (!trimmed) return

      const rowId = `scan-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
      const newRow: ScannedRow = {
        id: rowId,
        barcode: trimmed,
        name: '',
        food_type: null,
        category: currentLocation,
        loading: true,
      }

      // Append row at the bottom (newest at bottom)
      setRows((prev) => [...prev, newRow])
      onScan?.(trimmed)

      try {
        const product = await getProduct(trimmed)
        setRows((prev) =>
          prev.map((row) =>
            row.id === rowId
              ? {
                  ...row,
                  name: product.name,
                  food_type: product.food_type,
                  loading: false,
                }
              : row
          )
        )
      } catch {
        // On 404 or lookup failure, keep barcode, leave name empty, set loading false
        setRows((prev) =>
          prev.map((row) =>
            row.id === rowId
              ? {
                  ...row,
                  name: '',
                  food_type: null,
                  loading: false,
                }
              : row
          )
        )
      }
    },
    [currentLocation, onScan]
  )

  const handleAddBlank = useCallback(() => {
    const rowId = `blank-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
    const blankRow: ScannedRow = {
      id: rowId,
      barcode: null,
      name: '',
      food_type: null,
      category: currentLocation,
      loading: false,
    }
    setRows((prev) => [...prev, blankRow])
  }, [currentLocation])

  const handleRemove = useCallback((id: string) => {
    setRows((prev) => prev.filter((row) => row.id !== id))
  }, [])

  const handleNameChange = useCallback((id: string, name: string) => {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, name } : row))
    )
  }, [])

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!manualBarcode.trim()) return
    handleBarcode(manualBarcode)
    setManualBarcode('')
  }

  return (
    <div className="relative min-h-screen bg-background p-4 sm:p-6">
      <div className="mx-auto max-w-md space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Scan Products
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Scan barcodes or enter them manually to add to your fridge.
          </p>
        </div>

        {/* Location picker */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <LocationPicker
            value={currentLocation}
            onChange={setCurrentLocation}
          />
        </div>

        {/* Camera Feed Viewport */}
        <div
          data-testid="camera-feed"
          className="relative aspect-square w-full overflow-hidden rounded-xl bg-black shadow-inner flex items-center justify-center text-muted-foreground"
        >
          <div id="barcode-scanner-viewport" className="h-full w-full" />
          <span className="absolute text-xs text-zinc-400">
            Camera active — point at barcode
          </span>
        </div>

        {/* Manual Barcode Fallback */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
          <h2 className="text-sm font-medium text-foreground">
            Enter barcode manually
          </h2>
          <form onSubmit={handleManualSubmit} className="flex gap-2">
            <input
              type="text"
              aria-label="Enter barcode"
              placeholder="e.g. 012345678905"
              value={manualBarcode}
              onChange={(e) => setManualBarcode(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            />
            <button
              type="submit"
              className="shrink-0 rounded-md bg-primary px-3 py-1 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors"
            >
              Scan
            </button>
          </form>
        </div>

        {/* Scan Session List */}
        <ScanSessionList
          rows={rows}
          onRemove={handleRemove}
          onNameChange={handleNameChange}
          onAddBlank={handleAddBlank}
        />
      </div>
    </div>
  )
}
