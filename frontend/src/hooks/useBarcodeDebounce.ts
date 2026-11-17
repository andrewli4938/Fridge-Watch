import { useRef, useCallback } from 'react'

export interface UseBarcodeDebounceReturn {
  shouldAccept: (barcode: string) => boolean
  markDecoded: (barcode: string) => void
  reset: () => void
}

/**
 * useBarcodeDebounce
 * Prevents rapid re-reading of the same barcode within `delayMs` (default 2000ms).
 * Different barcodes are not debounced against each other.
 */
export function useBarcodeDebounce(delayMs: number = 2000): UseBarcodeDebounceReturn {
  const lastScannedRef = useRef<Map<string, number>>(new Map())

  const shouldAccept = useCallback(
    (barcode: string): boolean => {
      const now = Date.now()
      const lastTime = lastScannedRef.current.get(barcode)
      if (lastTime !== undefined && now - lastTime < delayMs) {
        return false
      }
      return true
    },
    [delayMs]
  )

  const markDecoded = useCallback((barcode: string): void => {
    lastScannedRef.current.set(barcode, Date.now())
  }, [])

  const reset = useCallback((): void => {
    lastScannedRef.current.clear()
  }, [])

  return { shouldAccept, markDecoded, reset }
}
