import { useState, useEffect, useRef, useCallback } from 'react'
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode'
import { CameraPermission } from '@/components/CameraPermission'
import { ManualBarcodeEntry } from '@/components/ManualBarcodeEntry'
import { useBarcodeDebounce } from '@/hooks/useBarcodeDebounce'

export interface ScannerPageProps {
  onScan?: (barcode: string) => void
}

export function ScannerPage({ onScan }: ScannerPageProps) {
  const [isCameraActive, setIsCameraActive] = useState(false)
  const [isFlashing, setIsFlashing] = useState(false)
  const [scannedHistory, setScannedHistory] = useState<string[]>([])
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
    (barcode: string) => {
      if (!shouldAccept(barcode)) {
        return
      }

      markDecoded(barcode)
      triggerFlash()
      onScan?.(barcode)
      setScannedHistory((prev) => [barcode, ...prev])
    },
    [shouldAccept, markDecoded, triggerFlash, onScan]
  )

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
              handleBarcode(decodedText)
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
  }, [isCameraActive, handleBarcode])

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

        {/* Camera Feed Viewport */}
        <CameraPermission
          onScan={handleBarcode}
          onStreamReady={() => setIsCameraActive(true)}
        >
          <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-black shadow-inner">
            <div id="barcode-scanner-viewport" className="h-full w-full" />
          </div>
        </CameraPermission>

        {/* Manual Barcode Fallback */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm space-y-3">
          <h2 className="text-sm font-medium text-foreground">
            Can&apos;t scan? Enter barcode manually:
          </h2>
          <ManualBarcodeEntry onSubmit={handleBarcode} />
        </div>

        {/* Scanned history log */}
        {scannedHistory.length > 0 && (
          <div className="rounded-xl border border-border bg-card p-4 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Recent Scans ({scannedHistory.length})
            </h3>
            <ul className="divide-y divide-border text-sm">
              {scannedHistory.map((barcode, idx) => (
                <li key={`${barcode}-${idx}`} className="py-1.5 font-mono text-xs">
                  {barcode}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}
