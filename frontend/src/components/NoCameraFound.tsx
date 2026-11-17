import type { ReactNode } from 'react'
import { ManualBarcodeEntry } from './ManualBarcodeEntry'

export interface NoCameraFoundProps {
  message?: string
  onScan?: (barcode: string) => void
  fallback?: ReactNode
}

export function NoCameraFound({
  message = 'No camera was found on this device.',
  onScan,
  fallback,
}: NoCameraFoundProps) {
  return (
    <div className="flex flex-col items-center justify-center p-6 text-center space-y-4 rounded-lg border border-border bg-card">
      <p className="text-muted-foreground font-medium text-sm sm:text-base">
        {message}
      </p>
      <div className="w-full max-w-sm pt-2">
        {fallback ?? <ManualBarcodeEntry onScan={onScan} />}
      </div>
    </div>
  )
}
