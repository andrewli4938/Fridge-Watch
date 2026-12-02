import { useState, useEffect, useRef, useCallback } from 'react'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import { CameraPermission } from '@/components/CameraPermission'
import { ManualBarcodeEntry } from '@/components/ManualBarcodeEntry'
import { LocationPicker, type StorageLocation } from '@/components/LocationPicker'
import { ScanSessionList, type ScannedRow } from '@/components/ScanSessionList'
import { ReviewButton } from '@/components/ReviewButton'
import { useBarcodeDebounce } from '@/hooks/useBarcodeDebounce'
import { UnauthorizedError } from '@/api'
import { getProduct } from '@/services/productApi'
import type { CustomCategory } from '@/types/foodItem'

/**
 * Agreed Handoff Contract with Andrew (US-2.4) for Review Screen:
 * Route: /review
 * HandoffRow shape:
 *   - barcode: string | null
 *   - name: string
 *   - category: 'fridge' | 'freezer'
 *   - category_id?: number | null
 *   - food_type: string | null
 * Compatible with POST /items/batch in docs/api-contract.md.
 * Rows with empty name are passed through for the review screen to handle/block.
 */
export interface HandoffRow {
  barcode: string | null
  name: string
  category: StorageLocation
  category_id?: number | null
  food_type: string | null
}

export interface ScannerPageProps {
  categories?: CustomCategory[]
  onScan?: (barcode: string) => void
  onReview?: (rows: HandoffRow[]) => void
  // The sign-in token, sent with each product lookup.
  token?: string
  // Aborted when the user signs out; a cancelled lookup changes nothing.
  signal?: AbortSignal
  // Called when the server refuses the token, so the app can return to login.
  onUnauthorized?: () => void
}

export function ScannerPage({ categories = [], onScan, onReview, token, signal, onUnauthorized }: ScannerPageProps) {
  const [currentLocation, setCurrentLocation] = useState<StorageLocation>('fridge')
  const [currentCategoryId, setCurrentCategoryId] = useState<number | null>(null)
  const [rows, setRows] = useState<ScannedRow[]>([])
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [isFlashing, setIsFlashing] = useState(false)
  const flashTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { shouldAccept, markDecoded } = useBarcodeDebounce(2000)

  const triggerFlash = useCallback(() => {
    setIsFlashing(true)
    if (flashTimeoutRef.current) {
      clearTimeout(flashTimeoutRef.current)
    }
    flashTimeoutRef.current = setTimeout(() => {
      setIsFlashing(false)
    }, 150)
  }, [])

  const handleBarcode = useCallback(
    async (barcode: string, options?: { skipDebounce?: boolean }) => {
      const trimmed = barcode.trim()
      if (!trimmed) return

      if (!options?.skipDebounce) {
        if (!shouldAccept(trimmed)) {
          return
        }
        markDecoded(trimmed)
      }

      triggerFlash()
      onScan?.(trimmed)

      const rowId = `scan-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
      const newRow: ScannedRow = {
        id: rowId,
        barcode: trimmed,
        name: '',
        food_type: null,
        category: currentLocation,
        ...(currentCategoryId !== null ? { category_id: currentCategoryId } : {}),
        loading: true,
      }

      // Append row at the bottom (newest at bottom)
      setRows((prev) => [...prev, newRow])

      try {
        const product = await getProduct(trimmed, { token, signal })
        if (signal?.aborted) return
        setRows((prev) =>
          prev.map((row) =>
            row.id === rowId
              ? {
                  ...row,
                  name: product.name,
                  food_type: product.food_type,
                  loading: false,
                  error: null,
                }
              : row
          )
        )
      } catch (err: unknown) {
        if (signal?.aborted) return
        const isUnauthorized = err instanceof UnauthorizedError
        // 404 produces blank-name row with no error; network/other errors show non-blocking inline error
        const is404 =
          Boolean(err && typeof err === 'object' && 'status' in err && (err as { status?: number }).status === 404) ||
          (err instanceof Error && err.message.toLowerCase().includes('not found'))

        setRows((prev) =>
          prev.map((row) =>
            row.id === rowId
              ? {
                  ...row,
                  name: '',
                  food_type: null,
                  loading: false,
                  error: is404 ? null : isUnauthorized ? 'Please log in again.' : 'Lookup failed (network error)',
                }
              : row
          )
        )
        // The row stops loading first, so it never spins forever if no handler is passed.
        if (isUnauthorized) onUnauthorized?.()
      }
    },
    [currentLocation, currentCategoryId, onScan, shouldAccept, markDecoded, triggerFlash, token, signal, onUnauthorized]
  )

  const handleBarcodeRef = useRef(handleBarcode)
  const handleStreamReady = useCallback(() => setIsCameraActive(true), [])

  useEffect(() => {
    handleBarcodeRef.current = handleBarcode
  }, [handleBarcode])

  useEffect(() => {
    if (!isCameraActive) return

    let isMounted = true
    let html5QrCode: Html5Qrcode | null = null

    try {
      html5QrCode = new Html5Qrcode('barcode-scanner-viewport', {
        formatsToSupport: [
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.UPC_A,
          Html5QrcodeSupportedFormats.UPC_E,
          Html5QrcodeSupportedFormats.EAN_8,
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.CODE_39,
          Html5QrcodeSupportedFormats.QR_CODE,
        ],
        verbose: false,
      })

      const qrConfig = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
      }

      html5QrCode
        .start(
          { facingMode: 'environment' },
          qrConfig,
          (decodedText) => {
            if (isMounted) {
              handleBarcodeRef.current(decodedText)
            }
          },
          () => {
            // Ignore frame decode misses during continuous stream
          }
        )
        .catch((err) => {
          console.error('Failed to start barcode scanner:', err)
        })
    } catch (err) {
      console.error('Html5Qrcode initialization error:', err)
    }

    return () => {
      isMounted = false
      if (html5QrCode) {
        html5QrCode
          .stop()
          .then(() => html5QrCode?.clear())
          .catch(() => {
            // Cleanup error handling
          })
      }
    }
  }, [isCameraActive])

  const handleAddBlank = useCallback(() => {
    const rowId = `blank-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`
    const blankRow: ScannedRow = {
      id: rowId,
      barcode: null,
      name: '',
      food_type: null,
      category: currentLocation,
      ...(currentCategoryId !== null ? { category_id: currentCategoryId } : {}),
      loading: false,
    }
    setRows((prev) => [...prev, blankRow])
  }, [currentLocation, currentCategoryId])

  const handleRemove = useCallback((id: string) => {
    setRows((prev) => prev.filter((row) => row.id !== id))
  }, [])

  const handleNameChange = useCallback((id: string, name: string) => {
    setRows((prev) =>
      prev.map((row) => (row.id === id ? { ...row, name } : row))
    )
  }, [])

  const handleReview = useCallback(() => {
    if (rows.length === 0) return
    const handoffRows: HandoffRow[] = rows.map(
      ({ barcode, name, category, category_id, food_type }) => ({
        barcode,
        name,
        category,
        ...(category_id != null ? { category_id } : {}),
        food_type,
      })
    )
    onReview?.(handoffRows)
    if (typeof window !== 'undefined' && window.history?.pushState) {
      window.history.pushState({ rows: handoffRows }, '', '/review')
    }
  }, [rows, onReview])

  return (
    <div className="relative min-h-screen bg-background p-4 sm:p-6">
      {/* Screen flash overlay feedback on successful scan */}
      {isFlashing && (
        <div
          data-testid="screen-flash-overlay"
          aria-hidden="true"
          className="fixed inset-0 z-50 pointer-events-none bg-white opacity-80 transition-opacity"
        />
      )}

      <div className="mx-auto max-w-md space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Scan Products
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Point camera at a barcode or enter it manually below.
          </p>
        </div>

        {/* Location picker */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <LocationPicker
            value={currentLocation}
            categoryId={currentCategoryId}
            categories={categories}
            onChange={setCurrentLocation}
            onCategoryChange={(nextCategory, nextCategoryId) => {
              setCurrentLocation(nextCategory)
              setCurrentCategoryId(nextCategoryId)
            }}
          />
        </div>

        {/* Camera Feed Viewport */}
        <div data-testid="camera-feed">
          <CameraPermission
            onScan={(code) => handleBarcode(code, { skipDebounce: true })}
            onStreamReady={handleStreamReady}
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-black shadow-inner flex items-center justify-center text-muted-foreground">
              <div id="barcode-scanner-viewport" className="h-full w-full" />
              <span className="absolute text-xs text-zinc-400">
                Camera active — point at barcode
              </span>
            </div>
          </CameraPermission>
        </div>

        {/* Manual Barcode Fallback */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
          <h2 className="text-sm font-medium text-foreground">
            Can&apos;t scan? Enter barcode manually:
          </h2>
          <ManualBarcodeEntry
            onSubmit={(code) => handleBarcode(code, { skipDebounce: true })}
          />
        </div>

        {/* Scan Session List */}
        <ScanSessionList
          rows={rows}
          categories={categories}
          onRemove={handleRemove}
          onNameChange={handleNameChange}
          onAddBlank={handleAddBlank}
        />

        {/* Review Handoff Action */}
        <ReviewButton
          rows={rows}
          onReview={handleReview}
        />
      </div>
    </div>
  )
}
