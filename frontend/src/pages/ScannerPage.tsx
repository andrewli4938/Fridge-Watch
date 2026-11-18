import { useState, useEffect, useRef, useCallback } from 'react'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import { CameraPermission } from '@/components/CameraPermission'
import { ManualBarcodeEntry } from '@/components/ManualBarcodeEntry'
import { LocationPicker, type StorageLocation } from '@/components/LocationPicker'
import { ScanSessionList, type ScannedRow } from '@/components/ScanSessionList'
import { ReviewButton } from '@/components/ReviewButton'
import { useBarcodeDebounce } from '@/hooks/useBarcodeDebounce'
import { getProduct } from '@/services/productApi'

/**
 * Agreed Handoff Contract with Andrew (US-2.4) for Review Screen:
 * Route: /review
 * HandoffRow shape:
 *   - barcode: string | null
 *   - name: string
 *   - category: 'fridge' | 'freezer' | 'unknown'
 *   - food_type: string | null
 * Compatible with POST /items/batch in docs/api-contract.md.
 * Rows with empty name are passed through for the review screen to handle/block.
 */
export interface HandoffRow {
  barcode: string | null
  name: string
  category: StorageLocation
  food_type: string | null
}

/**
 * Scanner tuning constants (A/B testing)
 */
const DISABLE_FLIP = true
const FORMATS_TO_SUPPORT: Html5QrcodeSupportedFormats[] = [
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.RSS_14,
  Html5QrcodeSupportedFormats.RSS_EXPANDED,
]

export interface ScannerPageProps {
  onScan?: (barcode: string) => void
  onReview?: (rows: HandoffRow[]) => void
}

export function ScannerPage({ onScan, onReview }: ScannerPageProps) {
  const [currentLocation, setCurrentLocation] = useState<StorageLocation>('unknown')
  const [rows, setRows] = useState<ScannedRow[]>([])
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [isFlashing, setIsFlashing] = useState(false)
  const flashTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Dev-only debug measurement state (STEP 0 & STEP 0b)
  const [debugFps, setDebugFps] = useState(0)
  const [totalDecodes, setTotalDecodes] = useState(0)
  const [lastDecodeDeltaMs, setLastDecodeDeltaMs] = useState<number | null>(null)
  const [lastDecodeFrames, setLastDecodeFrames] = useState<number | null>(null)
  const [framesAttemptedSinceLastDecode, setFramesAttemptedSinceLastDecode] = useState(0)
  const [decodeHistory, setDecodeHistory] = useState<Array<{ deltaMs: number; frames: number }>>([])
  const [trackSettings, setTrackSettings] = useState<{
    width?: number
    height?: number
    frameRate?: number
    label?: string
  } | null>(null)
  const [trackCapabilities, setTrackCapabilities] = useState<Record<string, unknown> | null>(null)

  const frameCountRef = useRef(0)
  const lastFpsTimeRef = useRef(0)
  const lastDecodeBaselineRef = useRef<number | null>(null)
  const framesSinceLastDecodeRef = useRef(0)

  const updateTrackSettings = useCallback(() => {
    const videoEl = document.querySelector<HTMLVideoElement>('#barcode-scanner-viewport video')
    const stream = videoEl?.srcObject as MediaStream | null
    const track = stream?.getVideoTracks()[0]
    if (track) {
      const settings = track.getSettings()
      setTrackSettings({
        width: settings.width,
        height: settings.height,
        frameRate: settings.frameRate,
        label: track.label || '(no label)',
      })

      try {
        if (typeof track.getCapabilities === 'function') {
          setTrackCapabilities(track.getCapabilities() as Record<string, unknown>)
        }
      } catch {
        // Ignore if getCapabilities is unsupported
      }
    }
  }, [])

  const updateTrackSettingsRef = useRef(updateTrackSettings)
  useEffect(() => {
    updateTrackSettingsRef.current = updateTrackSettings
  }, [updateTrackSettings])

  const onFrameProcessed = useCallback(() => {
    frameCountRef.current++
    framesSinceLastDecodeRef.current++
    const now = performance.now()
    if (!lastFpsTimeRef.current) {
      lastFpsTimeRef.current = now
      return
    }
    const elapsed = now - lastFpsTimeRef.current
    if (elapsed >= 1000) {
      setDebugFps(Math.round((frameCountRef.current * 1000) / elapsed))
      setFramesAttemptedSinceLastDecode(framesSinceLastDecodeRef.current)
      frameCountRef.current = 0
      lastFpsTimeRef.current = now
      updateTrackSettingsRef.current()
    }
  }, [])

  const onFrameProcessedRef = useRef(onFrameProcessed)
  useEffect(() => {
    onFrameProcessedRef.current = onFrameProcessed
  }, [onFrameProcessed])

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
        loading: true,
      }

      // Append row at the bottom (newest at bottom)
      setRows((prev) => [...prev, newRow])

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
                  error: null,
                }
              : row
          )
        )
      } catch (err: unknown) {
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
                  error: is404 ? null : 'Lookup failed (network error)',
                }
              : row
          )
        )
      }
    },
    [currentLocation, onScan, shouldAccept, markDecoded, triggerFlash]
  )

  useEffect(() => {
    if (!isCameraActive) return

    let isMounted = true
    let html5QrCode: Html5Qrcode | null = null

    try {
      html5QrCode = new Html5Qrcode('barcode-scanner-viewport', {
        formatsToSupport: FORMATS_TO_SUPPORT,
        verbose: false,
      })

      const qrConfig = {
        fps: 10,
        qrbox: { width: 250, height: 250 },
        disableFlip: DISABLE_FLIP,
      }

      html5QrCode
        .start(
          { facingMode: 'environment' },
          qrConfig,
          (decodedText) => {
            if (isMounted) {
              const now = performance.now()
              const elapsed = lastDecodeBaselineRef.current
                ? Math.round(now - lastDecodeBaselineRef.current)
                : null
              const framesAttempted = framesSinceLastDecodeRef.current

              // Reset baseline and attempted frame counter on every decode (STEP 0b)
              lastDecodeBaselineRef.current = now
              framesSinceLastDecodeRef.current = 0
              setFramesAttemptedSinceLastDecode(0)

              if (elapsed !== null) {
                setLastDecodeDeltaMs(elapsed)
                setLastDecodeFrames(framesAttempted)
                setDecodeHistory((prev) => [
                  ...prev,
                  { deltaMs: elapsed, frames: framesAttempted },
                ])
              }
              setTotalDecodes((prev) => prev + 1)
              onFrameProcessedRef.current()
              handleBarcode(decodedText)
            }
          },
          () => {
            if (isMounted) {
              onFrameProcessedRef.current()
            }
          }
        )
        .then(() => {
          lastDecodeBaselineRef.current = performance.now()
          framesSinceLastDecodeRef.current = 0
          setFramesAttemptedSinceLastDecode(0)
          updateTrackSettingsRef.current()
        })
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
  }, [isCameraActive, handleBarcode])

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

  const handleReview = useCallback(() => {
    if (rows.length === 0) return
    const handoffRows: HandoffRow[] = rows.map(
      ({ barcode, name, category, food_type }) => ({
        barcode,
        name,
        category,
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
            onChange={setCurrentLocation}
          />
        </div>

        {/* Dev-only debug strip (STEP 3) */}
        {import.meta.env.DEV && (
          <div
            data-testid="scanner-debug-strip"
            className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs font-mono text-amber-200 space-y-1.5"
          >
            <div className="flex items-center justify-between font-semibold border-b border-amber-500/20 pb-1">
              <span>SCANNER DEBUG (STEP 3)</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-zinc-400">formats: 8</span>
                <span className="text-[10px] text-zinc-400">flip: {DISABLE_FLIP ? 'off' : 'on'}</span>
                <span>{debugFps} fps</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
              <div>
                <span className="text-zinc-400">Total decodes:</span> {totalDecodes}
              </div>
              <div>
                <span className="text-zinc-400">Last decode:</span>{' '}
                {lastDecodeDeltaMs !== null
                  ? `${lastDecodeDeltaMs} ms (${lastDecodeFrames} frames)`
                  : 'none'}
              </div>
              <div className="col-span-2 text-zinc-300">
                <span className="text-zinc-400">Current search:</span>{' '}
                {framesAttemptedSinceLastDecode} frames attempted
              </div>
              {decodeHistory.length > 0 && (
                <div className="col-span-2 text-[10px] text-zinc-400 truncate">
                  History: {decodeHistory.slice(-4).map((d, i) => `#${i + 1}: ${d.deltaMs}ms (${d.frames}f)`).join(' | ')}
                </div>
              )}
              <div className="col-span-2 truncate">
                <span className="text-zinc-400">Track:</span>{' '}
                {trackSettings
                  ? `${trackSettings.width ?? '?'}x${trackSettings.height ?? '?'} @ ${trackSettings.frameRate ?? '?'}fps (${trackSettings.label})`
                  : 'Detecting track…'}
              </div>
            </div>

            {/* Read-only getCapabilities() display */}
            <div className="border-t border-amber-500/20 pt-1 text-[10px]">
              <span className="text-zinc-400 font-semibold">getCapabilities():</span>
              {trackCapabilities ? (
                <pre className="mt-1 max-h-28 overflow-y-auto overflow-x-auto rounded bg-black/50 p-1.5 text-[10px] text-amber-100 whitespace-pre-wrap">
                  {JSON.stringify(trackCapabilities, null, 2)}
                </pre>
              ) : (
                <span className="text-zinc-500 ml-1">Waiting for stream or unsupported</span>
              )}
            </div>
          </div>
        )}

        {/* Camera Feed Viewport */}
        <div data-testid="camera-feed">
          <CameraPermission
            onScan={(code) => handleBarcode(code, { skipDebounce: true })}
            onStreamReady={() => setIsCameraActive(true)}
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
