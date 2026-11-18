import type { ReactNode } from 'react'
import { ManualBarcodeEntry } from './ManualBarcodeEntry'

export interface PermissionDeniedProps {
  message?: string
  onScan?: (barcode: string) => void
  fallback?: ReactNode
}

export function PermissionDenied({
  message = 'Camera access was denied. Allow camera access in your browser or device settings, then reload.',
  onScan,
  fallback,
}: PermissionDeniedProps) {
  return (
    <div className="flex flex-col items-center justify-center p-6 text-center space-y-4 rounded-lg border border-border bg-card">
      <p className="text-destructive font-medium text-sm sm:text-base">
        {message}
      </p>
      <div className="w-full max-w-sm pt-2">
        {fallback ?? <ManualBarcodeEntry onScan={onScan} />}
      </div>
    </div>
  )
}
