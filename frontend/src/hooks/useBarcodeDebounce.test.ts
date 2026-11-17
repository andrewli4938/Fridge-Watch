import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useBarcodeDebounce } from './useBarcodeDebounce'

describe('useBarcodeDebounce', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('US-9-T-3: AC 3 - scanning the same barcode three times within 2 seconds accepts only the first scan', () => {
    const { result } = renderHook(() => useBarcodeDebounce(2000))

    let acceptedCount = 0

    // First scan
    act(() => {
      if (result.current.shouldAccept('123456789012')) {
        result.current.markDecoded('123456789012')
        acceptedCount++
      }
    })
    expect(acceptedCount).toBe(1)

    // Advance 500ms and scan again
    act(() => {
      vi.advanceTimersByTime(500)
      if (result.current.shouldAccept('123456789012')) {
        result.current.markDecoded('123456789012')
        acceptedCount++
      }
    })
    expect(acceptedCount).toBe(1)

    // Advance another 800ms (1300ms total) and scan a third time
    act(() => {
      vi.advanceTimersByTime(800)
      if (result.current.shouldAccept('123456789012')) {
        result.current.markDecoded('123456789012')
        acceptedCount++
      }
    })
    expect(acceptedCount).toBe(1)
  })

  it('US-9-T-3: AC 4 - scanning the same barcode again more than 2 seconds after the last decode accepts a second scan', () => {
    const { result } = renderHook(() => useBarcodeDebounce(2000))

    let acceptedCount = 0

    // First scan
    act(() => {
      if (result.current.shouldAccept('123456789012')) {
        result.current.markDecoded('123456789012')
        acceptedCount++
      }
    })
    expect(acceptedCount).toBe(1)

    // Advance 2100ms (> 2000ms)
    act(() => {
      vi.advanceTimersByTime(2100)
      if (result.current.shouldAccept('123456789012')) {
        result.current.markDecoded('123456789012')
        acceptedCount++
      }
    })
    expect(acceptedCount).toBe(2)
  })

  it('US-9-T-3: allows different barcodes within the 2 second debounce window', () => {
    const { result } = renderHook(() => useBarcodeDebounce(2000))

    let acceptedFirst = false
    let acceptedSecond = false

    act(() => {
      if (result.current.shouldAccept('BARCODE-A')) {
        result.current.markDecoded('BARCODE-A')
        acceptedFirst = true
      }
    })

    // Advance 200ms
    act(() => {
      vi.advanceTimersByTime(200)
      if (result.current.shouldAccept('BARCODE-B')) {
        result.current.markDecoded('BARCODE-B')
        acceptedSecond = true
      }
    })

    expect(acceptedFirst).toBe(true)
    expect(acceptedSecond).toBe(true)
  })
})
