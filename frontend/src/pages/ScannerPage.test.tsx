import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ScannerPage } from './ScannerPage'
import * as productApi from '@/services/productApi'

vi.mock('@/services/productApi')

describe('ScannerPage (US-9-T-4)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('US-9-T-4: AC 3 - session list and camera feed are both visible on the same screen simultaneously', () => {
    render(<ScannerPage />)

    // Camera feed and session list must both be in the DOM simultaneously
    expect(screen.getByTestId('camera-feed')).toBeInTheDocument()
    expect(screen.getByTestId('scan-session-list')).toBeInTheDocument()
  })

  it('US-9-T-4: AC 4 - location picker defaults to Unknown when scanner screen first opens', () => {
    render(<ScannerPage />)

    const picker = screen.getByRole('combobox', { name: /location|adding to/i })
    expect(picker).toHaveValue('unknown')
  })

  it('US-9-T-4: AC 1 - after a successful decode, a row appears in the session list showing product name from lookup', async () => {
    vi.mocked(productApi.getProduct).mockResolvedValueOnce({
      barcode: '123456789012',
      name: 'Organic Milk',
      food_type: 'dairy',
    })

    const { findByText } = render(<ScannerPage />)

    // Simulate decode event via onScan handler or test trigger
    const input = screen.getByLabelText(/enter barcode/i)
    fireEvent.change(input, { target: { value: '123456789012' } })
    fireEvent.click(screen.getByRole('button', { name: /scan|submit barcode/i }))

    expect(await findByText('Organic Milk')).toBeInTheDocument()
    expect(await findByText('123456789012')).toBeInTheDocument()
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
    expect(items[0]).toHaveTextContent(/unknown/i)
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
})
