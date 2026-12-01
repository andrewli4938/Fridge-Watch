import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { LocationPicker } from './LocationPicker'

describe('LocationPicker', () => {
  it('US-9-T-4: AC 4 - location picker displays selected location', () => {
    const handleChange = vi.fn()
    render(<LocationPicker value="fridge" onChange={handleChange} />)

    const select = screen.getByRole('combobox', { name: /location|adding to/i })
    expect(select).toHaveValue('fridge')
  })

  it('US-9-T-4: AC 5 - selecting Freezer calls onChange with "freezer"', () => {
    const handleChange = vi.fn()
    render(<LocationPicker value="fridge" onChange={handleChange} />)

    const select = screen.getByRole('combobox', { name: /location|adding to/i })
    fireEvent.change(select, { target: { value: 'freezer' } })

    expect(handleChange).toHaveBeenCalledWith('freezer')
  })

  it('US-15-T-1 AC5 renders only Fridge and Freezer options without Unknown', () => {
    render(<LocationPicker value="fridge" onChange={vi.fn()} />)

    const options = screen.getAllByRole('option')
    expect(options.map((option) => (option as HTMLOptionElement).value)).toEqual(['fridge', 'freezer'])
    expect(screen.queryByRole('option', { name: 'Unknown' })).not.toBeInTheDocument()
  })

  it('US-15-T-2 AC6 lists custom categories and emits parent and category_id', () => {
    const onChange = vi.fn()
    const onCategoryChange = vi.fn()
    render(
      <LocationPicker
        value="fridge"
        categoryId={null}
        categories={[{ id: 7, name: 'Crisper', parent: 'fridge' }]}
        onChange={onChange}
        onCategoryChange={onCategoryChange}
      />,
    )

    const select = screen.getByRole('combobox', { name: /location|adding to/i })
    expect(screen.getByRole('option', { name: 'Crisper (Fridge)' })).toHaveValue('custom:7')
    fireEvent.change(select, { target: { value: 'custom:7' } })

    expect(onChange).toHaveBeenCalledWith('fridge')
    expect(onCategoryChange).toHaveBeenCalledWith('fridge', 7)
  })
})
