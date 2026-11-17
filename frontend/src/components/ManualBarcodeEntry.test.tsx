import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { ManualBarcodeEntry } from './ManualBarcodeEntry'

describe('ManualBarcodeEntry', () => {
  it('US-9-T-3: AC 6 - typing a valid numeric barcode and submitting calls the submit callback', () => {
    const handleSubmit = vi.fn()
    render(<ManualBarcodeEntry onSubmit={handleSubmit} />)

    const input = screen.getByLabelText(/barcode number/i)
    const button = screen.getByRole('button', { name: /submit|add/i })

    fireEvent.change(input, { target: { value: '012345678905' } })
    fireEvent.click(button)

    expect(handleSubmit).toHaveBeenCalledTimes(1)
    expect(handleSubmit).toHaveBeenCalledWith('012345678905')
    // Input should be cleared after a successful submit
    expect(input).toHaveValue('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('US-9-T-3: AC 7 - submitting an empty string shows an inline validation message and does not submit', () => {
    const handleSubmit = vi.fn()
    render(<ManualBarcodeEntry onSubmit={handleSubmit} />)

    const button = screen.getByRole('button', { name: /submit|add/i })
    fireEvent.click(button)

    expect(handleSubmit).not.toHaveBeenCalled()
    const errorMsg = screen.getByRole('alert')
    expect(errorMsg).toHaveTextContent(/please enter a numeric barcode/i)
  })

  it('US-9-T-3: AC 7 - submitting non-numeric characters shows an inline validation message and does not submit', () => {
    const handleSubmit = vi.fn()
    render(<ManualBarcodeEntry onSubmit={handleSubmit} />)

    const input = screen.getByLabelText(/barcode number/i)
    const button = screen.getByRole('button', { name: /submit|add/i })

    fireEvent.change(input, { target: { value: '1234abc' } })
    fireEvent.click(button)

    expect(handleSubmit).not.toHaveBeenCalled()
    const errorMsg = screen.getByRole('alert')
    expect(errorMsg).toHaveTextContent(/please enter a numeric barcode/i)
  })

  it('US-9-T-3: clears the error message when user starts typing again', () => {
    render(<ManualBarcodeEntry onSubmit={vi.fn()} />)

    const input = screen.getByLabelText(/barcode number/i)
    const button = screen.getByRole('button', { name: /submit|add/i })

    // Trigger error
    fireEvent.click(button)
    expect(screen.getByRole('alert')).toBeInTheDocument()

    // Type new character
    fireEvent.change(input, { target: { value: '1' } })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})
