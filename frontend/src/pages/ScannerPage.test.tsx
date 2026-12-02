import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, act, waitFor } from '@testing-library/react'
import { ScannerPage } from './ScannerPage'
import * as productApi from '@/services/productApi'
import { UnauthorizedError } from '@/api'

vi.mock('@/services/productApi')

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

describe('ScannerPage (US-9-T-3)', () => {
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

  it('keeps the camera running across scans and location changes instead of stopping and re-requesting (#141)', async () => {
    vi.mocked(productApi.getProduct).mockResolvedValue({
      barcode: '012345678905',
      name: 'Organic Milk',
      food_type: 'dairy',
    })
    await renderScannerPage()

    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledTimes(1)
    expect(mockTrack.stop).not.toHaveBeenCalled()
    expect(mockStart).toHaveBeenCalledTimes(1)
    expect(mockStop).not.toHaveBeenCalled()

    await act(async () => {
      capturedScanSuccessCallback!('012345678905')
      vi.advanceTimersByTime(160)
      await Promise.resolve()
    })

    const picker = screen.getByRole('combobox', { name: /location|adding to/i })
    fireEvent.change(picker, { target: { value: 'freezer' } })

    await act(async () => {
      capturedScanSuccessCallback!('987654321098')
      vi.advanceTimersByTime(160)
      await Promise.resolve()
    })

    expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledTimes(1)
    expect(mockTrack.stop).not.toHaveBeenCalled()
    expect(mockStart).toHaveBeenCalledTimes(1)
    expect(mockStop).not.toHaveBeenCalled()
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent(/fridge/i)
    expect(items[1]).toHaveTextContent(/freezer/i)
  })
})

describe('ScannerPage (US-9-T-4)', () => {
  beforeEach(() => {
    vi.clearAllMocks()

    const mockTrack = {
      stop: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }

    const mockStream = {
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
  })

  it('US-9-T-4: AC 3 - session list and camera feed are both visible on the same screen simultaneously', () => {
    render(<ScannerPage />)

    // Camera feed and session list must both be in the DOM simultaneously
    expect(screen.getByTestId('camera-feed')).toBeInTheDocument()
    expect(screen.getByTestId('scan-session-list')).toBeInTheDocument()
  })

  it('US-9-T-4: AC 4 - location picker defaults to Fridge when scanner screen first opens', () => {
    render(<ScannerPage />)

    const picker = screen.getByRole('combobox', { name: /location|adding to/i })
    expect(picker).toHaveValue('fridge')
  })

  it('US-15-T-1 AC5 location picker defaults to fridge and offers only Fridge and Freezer', () => {
    render(<ScannerPage />)

    const picker = screen.getByRole('combobox', { name: /location|adding to/i }) as HTMLSelectElement
    expect(picker).toHaveValue('fridge')
    expect(Array.from(picker.options).map((option) => option.value)).toEqual(['fridge', 'freezer'])
  })

  it('US-15-T-2 AC6 passes selected custom category parent and category_id to onReview', async () => {
    vi.mocked(productApi.getProduct).mockResolvedValueOnce({
      barcode: '123456789012',
      name: 'Ice Cream',
      food_type: 'dairy',
    })
    const onReview = vi.fn()
    render(
      <ScannerPage
        categories={[{ id: 5, name: 'Dessert Shelf', parent: 'freezer' }]}
        onReview={onReview}
      />,
    )

    fireEvent.change(screen.getByRole('combobox', { name: /location|adding to/i }), {
      target: { value: 'custom:5' },
    })
    fireEvent.change(screen.getByLabelText(/enter barcode/i), { target: { value: '123456789012' } })
    fireEvent.click(screen.getByRole('button', { name: /scan|submit barcode/i }))
    await screen.findByText('Ice Cream')

    fireEvent.click(screen.getByRole('button', { name: /review/i }))
    expect(onReview).toHaveBeenCalledWith([
      {
        barcode: '123456789012',
        name: 'Ice Cream',
        category: 'freezer',
        category_id: 5,
        food_type: 'dairy',
      },
    ])
  })

  it('US-9-T-4: AC 1 - after a successful decode, a row appears in the session list showing product name from lookup', async () => {
    vi.mocked(productApi.getProduct).mockResolvedValueOnce({
      barcode: '123456789012',
      name: 'Organic Milk',
      food_type: 'dairy',
    })

    render(<ScannerPage />)

    // Simulate decode event via onScan handler or test trigger
    const input = screen.getByLabelText(/enter barcode/i)
    fireEvent.change(input, { target: { value: '123456789012' } })
    fireEvent.click(screen.getByRole('button', { name: /scan|submit barcode/i }))

    expect(await screen.findByText('Organic Milk')).toBeInTheDocument()
    expect(await screen.findByText('123456789012')).toBeInTheDocument()
  })

  it('US-9-T-4: AC 2 - when GET /products/{barcode} returns 404, a row still appears with blank, focused name field and barcode retained', async () => {
    vi.mocked(productApi.getProduct).mockRejectedValueOnce({ status: 404, message: 'Not found' })

    render(<ScannerPage />)

    const input = screen.getByLabelText(/enter barcode/i)
    fireEvent.change(input, { target: { value: '999999999999' } })
    fireEvent.click(screen.getByRole('button', { name: /scan|submit barcode/i }))

    await waitFor(() => {
      expect(screen.getByText('999999999999')).toBeInTheDocument()
    })

    const nameInput = screen.getByRole('textbox', { name: /product name/i })
    expect(nameInput).toHaveValue('')
    expect(nameInput).toHaveFocus()
  })

  it('US-9-T-4: AC 5 - row added after changing picker to Freezer carries category freezer; prior rows unaffected', async () => {
    vi.mocked(productApi.getProduct)
      .mockResolvedValueOnce({
        barcode: '111111111111',
        name: 'Item 1',
        food_type: 'other',
      })
      .mockResolvedValueOnce({
        barcode: '222222222222',
        name: 'Item 2',
        food_type: 'other',
      })

    render(<ScannerPage />)

    // First scan with default Unknown
    const input = screen.getByLabelText(/enter barcode/i)
    const scanButton = screen.getByRole('button', { name: /scan|submit barcode/i })

    fireEvent.change(input, { target: { value: '111111111111' } })
    fireEvent.click(scanButton)

    await waitFor(() => {
      expect(screen.getByText('Item 1')).toBeInTheDocument()
    })

    // Change picker to Freezer
    const picker = screen.getByRole('combobox', { name: /location|adding to/i })
    fireEvent.change(picker, { target: { value: 'freezer' } })

    // Second scan with Freezer selected
    fireEvent.change(input, { target: { value: '222222222222' } })
    fireEvent.click(scanButton)

    await waitFor(() => {
      expect(screen.getByText('Item 2')).toBeInTheDocument()
    })

    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent(/fridge/i)
    expect(items[1]).toHaveTextContent(/freezer/i)
  })

  it('US-9-T-4: AC 6 - tapping remove on a row deletes only that row; all other rows remain in order', async () => {
    vi.mocked(productApi.getProduct)
      .mockResolvedValueOnce({ barcode: '111', name: 'First Item', food_type: null })
      .mockResolvedValueOnce({ barcode: '222', name: 'Second Item', food_type: null })
      .mockResolvedValueOnce({ barcode: '333', name: 'Third Item', food_type: null })

    render(<ScannerPage />)

    const input = screen.getByLabelText(/enter barcode/i)
    const scanButton = screen.getByRole('button', { name: /scan|submit barcode/i })

    fireEvent.change(input, { target: { value: '111' } })
    fireEvent.click(scanButton)
    await screen.findByText('First Item')

    fireEvent.change(input, { target: { value: '222' } })
    fireEvent.click(scanButton)
    await screen.findByText('Second Item')

    fireEvent.change(input, { target: { value: '333' } })
    fireEvent.click(scanButton)
    await screen.findByText('Third Item')

    // Remove the second item
    const removeButtons = screen.getAllByRole('button', { name: /remove|delete/i })
    fireEvent.click(removeButtons[1])

    await waitFor(() => {
      expect(screen.queryByText('Second Item')).not.toBeInTheDocument()
    })

    const remainingItems = screen.getAllByRole('listitem')
    expect(remainingItems).toHaveLength(2)
    expect(remainingItems[0]).toHaveTextContent('First Item')
    expect(remainingItems[1]).toHaveTextContent('Third Item')
  })

  it('US-9-T-4: AC 7 - tapping "Add item manually" adds a blank row with no barcode and a focused name field', () => {
    render(<ScannerPage />)

    const addManualButton = screen.getByRole('button', { name: /add item manually/i })
    fireEvent.click(addManualButton)

    const rows = screen.getAllByRole('listitem')
    expect(rows).toHaveLength(1)

    const nameInput = screen.getByRole('textbox', { name: /product name/i })
    expect(nameInput).toHaveValue('')
    expect(nameInput).toHaveFocus()
  })

  it('US-9-T-4: AC 8 - scanning the same product barcode twice (after debounce window) produces two separate rows in list', async () => {
    vi.mocked(productApi.getProduct).mockResolvedValue({
      barcode: '12345',
      name: 'Duplicate Item',
      food_type: null,
    })

    render(<ScannerPage />)

    const input = screen.getByLabelText(/enter barcode/i)
    const scanButton = screen.getByRole('button', { name: /scan|submit barcode/i })

    // First scan
    fireEvent.change(input, { target: { value: '12345' } })
    fireEvent.click(scanButton)
    await screen.findByText('Duplicate Item')

    // Second scan (simulated after debounce)
    fireEvent.change(input, { target: { value: '12345' } })
    fireEvent.click(scanButton)

    await waitFor(() => {
      const items = screen.getAllByRole('listitem')
      expect(items).toHaveLength(2)
      expect(items[0]).toHaveTextContent('12345')
      expect(items[1]).toHaveTextContent('12345')
    })
  })

  describe('ScannerPage (US-9-T-5: Handoff & Review)', () => {
    it('US-9-T-5: AC 2 - Review button is rendered and disabled when the session list is empty', () => {
      render(<ScannerPage />)

      const reviewButton = screen.getByRole('button', { name: /review/i })
      expect(reviewButton).toBeInTheDocument()
      expect(reviewButton).toBeDisabled()
    })

    it('US-9-T-5: AC 1 - opens review screen pre-filled with every row from the session list when Review is tapped', async () => {
      vi.mocked(productApi.getProduct).mockResolvedValueOnce({
        barcode: '111',
        name: 'Organic Milk',
        food_type: 'dairy',
      })

      const onReview = vi.fn()
      const pushStateSpy = vi.spyOn(window.history, 'pushState')

      render(<ScannerPage onReview={onReview} />)

      const input = screen.getByLabelText(/enter barcode/i)
      const scanButton = screen.getByRole('button', { name: /scan|submit barcode/i })

      fireEvent.change(input, { target: { value: '111' } })
      fireEvent.click(scanButton)
      await screen.findByText('Organic Milk')

      const reviewButton = screen.getByRole('button', { name: /review/i })
      expect(reviewButton).not.toBeDisabled()

      fireEvent.click(reviewButton)

      expect(onReview).toHaveBeenCalledTimes(1)
      expect(onReview).toHaveBeenCalledWith([
        {
          barcode: '111',
          name: 'Organic Milk',
          category: 'fridge',
          food_type: 'dairy',
        },
      ])
      expect(pushStateSpy).toHaveBeenCalledWith(
        {
          rows: [
            {
              barcode: '111',
              name: 'Organic Milk',
              category: 'fridge',
              food_type: 'dairy',
            },
          ],
        },
        '',
        '/review'
      )
      pushStateSpy.mockRestore()
    })

    it('US-9-T-5: AC 4 - a barcode not found in backend produces a row with blank name passed to review screen', async () => {
      vi.mocked(productApi.getProduct).mockRejectedValueOnce(new Error('Product not found'))

      const onReview = vi.fn()
      render(<ScannerPage onReview={onReview} />)

      const input = screen.getByLabelText(/enter barcode/i)
      const scanButton = screen.getByRole('button', { name: /scan|submit barcode/i })

      fireEvent.change(input, { target: { value: '404000' } })
      fireEvent.click(scanButton)

      const nameInput = await screen.findByRole('textbox', { name: /product name/i })
      expect(nameInput).toHaveValue('')

      const reviewButton = screen.getByRole('button', { name: /review/i })
      expect(reviewButton).not.toBeDisabled()

      fireEvent.click(reviewButton)

      expect(onReview).toHaveBeenCalledWith([
        {
          barcode: '404000',
          name: '',
          category: 'fridge',
          food_type: null,
        },
      ])
    })

    it('US-9-T-5: AC 5 - a network error on product lookup does not crash session and allows proceeding to review screen', async () => {
      vi.mocked(productApi.getProduct).mockRejectedValueOnce(new TypeError('Failed to fetch'))

      const onReview = vi.fn()
      render(<ScannerPage onReview={onReview} />)

      const input = screen.getByLabelText(/enter barcode/i)
      const scanButton = screen.getByRole('button', { name: /scan|submit barcode/i })

      fireEvent.change(input, { target: { value: '987654' } })
      fireEvent.click(scanButton)

      // Session still adds row, shows non-blocking inline error, and does not crash
      const nameInput = await screen.findByRole('textbox', { name: /product name/i })
      expect(nameInput).toBeInTheDocument()
      expect(await screen.findByText('Lookup failed (network error)')).toBeInTheDocument()

      const reviewButton = screen.getByRole('button', { name: /review/i })
      expect(reviewButton).not.toBeDisabled()

      fireEvent.click(reviewButton)

      expect(onReview).toHaveBeenCalledWith([
        {
          barcode: '987654',
          name: '',
          category: 'fridge',
          food_type: null,
        },
      ])
    })
  })
})

describe('ScannerPage token checks (US-1-T-11)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const mockStream = { getTracks: vi.fn(() => []), getVideoTracks: vi.fn(() => []) } as unknown as MediaStream
    Object.defineProperty(navigator, 'mediaDevices', {
      writable: true,
      configurable: true,
      value: { getUserMedia: vi.fn().mockResolvedValue(mockStream) },
    })
  })

  function enterBarcode(barcode: string) {
    fireEvent.change(screen.getByLabelText(/enter barcode/i), { target: { value: barcode } })
    fireEvent.click(screen.getByRole('button', { name: /scan|submit barcode/i }))
  }

  it('US-1-T-11 AC7 looking up a barcode sends the token', async () => {
    vi.mocked(productApi.getProduct).mockResolvedValueOnce({ barcode: '123456789012', name: 'Organic Milk', food_type: 'dairy' })
    render(<ScannerPage token="abc" />)

    enterBarcode('123456789012')

    await waitFor(() => expect(productApi.getProduct).toHaveBeenCalledWith('123456789012', { token: 'abc' }))
  })

  it('US-1-T-11 AC9 a refused lookup calls onUnauthorized', async () => {
    vi.mocked(productApi.getProduct).mockRejectedValueOnce(new UnauthorizedError('Please log in again.'))
    const onUnauthorized = vi.fn()
    render(<ScannerPage token="old" onUnauthorized={onUnauthorized} />)

    enterBarcode('123456789012')

    await waitFor(() => expect(onUnauthorized).toHaveBeenCalledTimes(1))
    expect(screen.queryByText('Lookup failed (network error)')).not.toBeInTheDocument()
  })

  it('US-1-T-11 AC9 a refused lookup stops loading and says to log in again', async () => {
    vi.mocked(productApi.getProduct).mockRejectedValueOnce(new UnauthorizedError('Please log in again.'))
    render(<ScannerPage />)

    enterBarcode('123456789012')

    expect(await screen.findByText('Please log in again.')).toBeInTheDocument()
  })

  it('US-1-T-11 AC10 a lookup cancelled by logging out does not call onUnauthorized', async () => {
    let reject!: (cause: unknown) => void
    vi.mocked(productApi.getProduct).mockReturnValueOnce(new Promise((_, fail) => { reject = fail }))
    const session = new AbortController()
    const onUnauthorized = vi.fn()
    render(<ScannerPage token="abc" signal={session.signal} onUnauthorized={onUnauthorized} />)
    enterBarcode('123456789012')
    await waitFor(() => expect(productApi.getProduct).toHaveBeenCalledWith('123456789012', { token: 'abc', signal: session.signal }))

    session.abort()
    await act(async () => { reject(new UnauthorizedError('Please log in again.')) })

    expect(onUnauthorized).not.toHaveBeenCalled()
  })
})
