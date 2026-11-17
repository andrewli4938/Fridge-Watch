import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { ScannerPage } from './ScannerPage'

// Hoist mock references for Html5Qrcode
const mockStart = vi.fn()
const mockStop = vi.fn().mockResolvedValue(undefined)
const mockClear = vi.fn().mockResolvedValue(undefined)

let capturedScanSuccessCallback: ((decodedText: string) => void) | null = null

vi.mock('html5-qrcode', () => {
  return {
    Html5QrcodeSupportedFormats: {
      EAN_13: 0,
      UPC_A: 1,
      UPC_E: 2,
      EAN_8: 3,
      CODE_128: 4,
      CODE_39: 5,
      QR_CODE: 6,
    },
    Html5Qrcode: class {
      isScanning = true
      start = mockStart.mockImplementation(
        (_camera, _config, onScanSuccess) => {
          capturedScanSuccessCallback = onScanSuccess
          return Promise.resolve()
        }
      )
      stop = mockStop
      clear = mockClear
    },
  }
})

describe('ScannerPage', () => {
  let mockTrack: {
    stop: ReturnType<typeof vi.fn>
    addEventListener: ReturnType<typeof vi.fn>
    removeEventListener: ReturnType<typeof vi.fn>
  }
  let mockStream: MediaStream
  let mockVibrate: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.useFakeTimers()
    capturedScanSuccessCallback = null
    mockStart.mockClear()
    mockStop.mockClear()
    mockClear.mockClear()

    mockTrack = {
      stop: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }

    mockStream = {
      getTracks: vi.fn(() => [mockTrack as unknown as MediaStreamTrack]),
      getVideoTracks: vi.fn(() => [mockTrack as unknown as MediaStreamTrack]),
    } as unknown as MediaStream

    Object.defineProperty(navigator, 'mediaDevices', {
      writable: true,
      configurable: true,
      value: {
        getUserMedia: vi.fn().mockResolvedValue(mockStream),
      },
    })

    // Mock navigator.vibrate to ensure it is NEVER called (AC 5)
    mockVibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', {
      writable: true,
      configurable: true,
      value: mockVibrate,
    })
  })

  afterEach(() => {
    act(() => {
      vi.runOnlyPendingTimers()
    })
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  const renderScannerPage = async (onScan?: (barcode: string) => void) => {
    let result: ReturnType<typeof render>
    await act(async () => {
      result = render(<ScannerPage onScan={onScan} />)
      // Flush microtasks for getUserMedia resolution and stream ready callback
      await Promise.resolve()
      await Promise.resolve()
    })
    return result!
  }

  it('US-9-T-3: AC 1 - starts continuous decode loop when camera is granted', async () => {
    await renderScannerPage()
    expect(mockStart).toHaveBeenCalled()
  })

  it('US-9-T-3: AC 3 - scanning the same barcode 3 times within 2 seconds emits onScan only once', async () => {
    const handleScan = vi.fn()
    await renderScannerPage(handleScan)

    expect(capturedScanSuccessCallback).not.toBeNull()

    // 1st scan
    act(() => {
      capturedScanSuccessCallback!('012345678905')
      vi.advanceTimersByTime(160)
    })
    expect(handleScan).toHaveBeenCalledTimes(1)
    expect(handleScan).toHaveBeenCalledWith('012345678905')

    // 2nd scan at 500ms
    act(() => {
      vi.advanceTimersByTime(340) // total 500ms
      capturedScanSuccessCallback!('012345678905')
      vi.advanceTimersByTime(160)
    })
    expect(handleScan).toHaveBeenCalledTimes(1)

    // 3rd scan at 1200ms
    act(() => {
      vi.advanceTimersByTime(540) // total 1200ms
      capturedScanSuccessCallback!('012345678905')
      vi.advanceTimersByTime(160)
    })
    expect(handleScan).toHaveBeenCalledTimes(1)
  })

  it('US-9-T-3: AC 4 - scanning the same barcode again more than 2 seconds later emits onScan a second time', async () => {
    const handleScan = vi.fn()
    await renderScannerPage(handleScan)

    // 1st scan
    act(() => {
      capturedScanSuccessCallback!('012345678905')
      vi.advanceTimersByTime(160)
    })
    expect(handleScan).toHaveBeenCalledTimes(1)

    // Advance > 2000ms debounce threshold
    act(() => {
      vi.advanceTimersByTime(2100)
      capturedScanSuccessCallback!('012345678905')
      vi.advanceTimersByTime(160)
    })
    expect(handleScan).toHaveBeenCalledTimes(2)
  })

  it('US-9-T-3: AC 5 - triggers visible screen flash overlay on decode and does NOT call navigator.vibrate', async () => {
    const handleScan = vi.fn()
    await renderScannerPage(handleScan)

    expect(screen.queryByTestId('screen-flash-overlay')).not.toBeInTheDocument()

    // Scan a barcode
    act(() => {
      capturedScanSuccessCallback!('012345678905')
    })

    // Screen flash overlay must be present immediately
    expect(screen.getByTestId('screen-flash-overlay')).toBeInTheDocument()

    // navigator.vibrate must NOT be called on iPhone Safari
    expect(mockVibrate).not.toHaveBeenCalled()

    // After 150ms flash duration, overlay disappears
    act(() => {
      vi.advanceTimersByTime(160)
    })
    expect(screen.queryByTestId('screen-flash-overlay')).not.toBeInTheDocument()
  })

  it('US-9-T-3: AC 6 - manual entry fallback submits barcode and invokes onScan', async () => {
    const handleScan = vi.fn()
    await renderScannerPage(handleScan)

    const input = screen.getByLabelText(/barcode number/i)
    const submitBtn = screen.getByRole('button', { name: /submit/i })

    act(() => {
      fireEvent.change(input, { target: { value: '987654321098' } })
    })

    act(() => {
      fireEvent.click(submitBtn)
      vi.advanceTimersByTime(160)
    })

    expect(handleScan).toHaveBeenCalledWith('987654321098')
  })

  it('US-9-T-3: AC 7 - submitting empty or non-numeric value in manual entry shows validation error and does not emit onScan', async () => {
    const handleScan = vi.fn()
    await renderScannerPage(handleScan)

    const submitBtn = screen.getByRole('button', { name: /submit/i })

    // Empty submit
    act(() => {
      fireEvent.click(submitBtn)
    })
    expect(handleScan).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toHaveTextContent(/please enter a numeric barcode/i)
  })
})
