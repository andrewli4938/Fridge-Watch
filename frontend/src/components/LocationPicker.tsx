export type StorageLocation = 'fridge' | 'freezer' | 'unknown'

export interface LocationPickerProps {
  value: StorageLocation
  onChange: (value: StorageLocation) => void
  disabled?: boolean
  className?: string
}

export function LocationPicker({
  value,
  onChange,
  disabled = false,
  className = '',
}: LocationPickerProps) {
  return (
    <div className={`flex items-center gap-2 ${className}`.trim()}>
      <label
        htmlFor="location-picker-select"
        className="text-sm font-medium text-foreground whitespace-nowrap"
      >
        Adding to:
      </label>
      <select
        id="location-picker-select"
        aria-label="Location"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value as StorageLocation)}
        className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
      >
        <option value="unknown">Unknown</option>
        <option value="fridge">Fridge</option>
        <option value="freezer">Freezer</option>
      </select>
    </div>
  )
}
