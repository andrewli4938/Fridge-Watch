import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { LocationPicker } from './LocationPicker'

describe('LocationPicker', () => {
  it('US-9-T-4: AC 4 - location picker displays Unknown by default', () => {
    const handleChange = vi.fn()
    render(<LocationPicker value="unknown" onChange={handleChange} />)

    const select = screen.getByRole('combobox', { name: /location|adding to/i })
    expect(select).toHaveValue('unknown')
  })

  it('US-9-T-4: AC 5 - selecting Freezer calls onChange with "freezer"', () => {
    const handleChange = vi.fn()
    render(<LocationPicker value="unknown" onChange={handleChange} />)

    const select = screen.getByRole('combobox', { name: /location|adding to/i })
    fireEvent.change(select, { target: { value: 'freezer' } })

    expect(handleChange).toHaveBeenCalledWith('freezer')
  })

  it('US-9-T-4: renders options for Fridge, Freezer, and Unknown', () => {
    render(<LocationPicker value="unknown" onChange={vi.fn()} />)

    expect(screen.getByRole('option', { name: 'Fridge' })).toHaveValue('fridge')
    expect(screen.getByRole('option', { name: 'Freezer' })).toHaveValue('freezer')
    expect(screen.getByRole('option', { name: 'Unknown' })).toHaveValue('unknown')
  })
})
