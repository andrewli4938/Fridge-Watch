import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ReviewPage } from '@/pages/ReviewPage'
import type { HandoffRow } from '@/pages/ScannerPage'
import { FOOD_TYPES } from '@/types/foodItem'

const yogurt: HandoffRow = { barcode: '111', name: 'Greek Yogurt', category: 'fridge', food_type: 'dairy' }
const peas: HandoffRow = { barcode: '222', name: 'Peas', category: 'freezer', food_type: null }
const unfound: HandoffRow = { barcode: '333', name: '', category: 'unknown', food_type: null }

function field(label: string, row: number) {
  return screen.getByLabelText(`${label} for row ${row}`) as HTMLInputElement
}
function bodyRows() {
  return screen.getAllByRole('row').slice(1)
}
function names() {
  return bodyRows().map((_, index) => field('Name', index + 1).value)
}

describe('ReviewPage (US-7-T-1)', () => {
  afterEach(cleanup)

  it('US-7-T-1 AC2 shows one row per scanned row with its scanned values and blank dates', () => {
    render(<ReviewPage rows={[yogurt, peas]} onBack={vi.fn()} />)
    expect(screen.getByRole('heading', { name: 'Review scanned food' })).toBeVisible()
    expect(bodyRows()).toHaveLength(2)
    expect(field('Name', 1).value).toBe('Greek Yogurt')
    expect(field('Location', 1).value).toBe('fridge')
    expect(field('Food type', 1).value).toBe('dairy')
    expect(field('Name', 2).value).toBe('Peas')
    expect(field('Location', 2).value).toBe('freezer')
    for (const row of [1, 2]) {
      expect(field('Printed date', row).value).toBe('')
      expect(field('Opened date', row).value).toBe('')
      expect(field('Shelf life (days)', row).value).toBe('')
    }
  })

  it('US-7-T-1 AC3 shows an unfound product with an empty name and food type None', () => {
    render(<ReviewPage rows={[unfound]} onBack={vi.fn()} />)
    expect(field('Name', 1).value).toBe('')
    const foodType = field('Food type', 1) as unknown as HTMLSelectElement
    expect(foodType.value).toBe('')
    expect(foodType.selectedOptions[0].textContent).toBe('None')
  })

  it('US-7-T-1 AC10 Back to inventory calls onBack', () => {
    const onBack = vi.fn()
    render(<ReviewPage rows={[yogurt]} onBack={onBack} />)
    fireEvent.click(screen.getByRole('button', { name: 'Back to inventory' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('US-7-T-1 AC4 edits each field on one row and leaves the other rows unchanged', () => {
    render(<ReviewPage rows={[yogurt, peas, unfound]} onBack={vi.fn()} />)
    fireEvent.change(field('Name', 2), { target: { value: 'Frozen peas' } })
    fireEvent.change(field('Location', 2), { target: { value: 'fridge' } })
    fireEvent.change(field('Food type', 2), { target: { value: 'produce' } })
    fireEvent.change(field('Shelf life (days)', 2), { target: { value: '3' } })
    expect(field('Name', 2).value).toBe('Frozen peas')
    expect(field('Location', 2).value).toBe('fridge')
    expect(field('Food type', 2).value).toBe('produce')
    expect(field('Shelf life (days)', 2).value).toBe('3')
    // A dated row moves below the undated ones (AC9), so rows are followed by name from here.
    fireEvent.change(field('Printed date', 2), { target: { value: '2026-12-01' } })
    expect(names()).toEqual(['Greek Yogurt', '', 'Frozen peas'])
    expect(field('Printed date', 3).value).toBe('2026-12-01')
    fireEvent.change(field('Opened date', 2), { target: { value: '2026-11-20' } })
    expect(names()).toEqual(['Greek Yogurt', 'Frozen peas', ''])
    expect(field('Opened date', 3).value).toBe('2026-11-20')
    expect(field('Printed date', 2).value).toBe('2026-12-01')
    expect(field('Opened date', 2).value).toBe('')
    expect(field('Name', 1).value).toBe('Greek Yogurt')
    expect(field('Location', 1).value).toBe('fridge')
    expect(field('Food type', 1).value).toBe('dairy')
    expect(field('Printed date', 1).value).toBe('')
    expect(field('Shelf life (days)', 1).value).toBe('')
    expect(field('Location', 3).value).toBe('unknown')
    expect(field('Printed date', 3).value).toBe('')
  })

  it('US-7-T-1 AC5 location and food type offer only the allowed values', () => {
    render(<ReviewPage rows={[yogurt]} onBack={vi.fn()} />)
    const optionValues = (label: string) =>
      Array.from((field(label, 1) as unknown as HTMLSelectElement).options).map((option) => option.value)
    expect(optionValues('Location')).toEqual(['fridge', 'freezer', 'unknown'])
    expect(optionValues('Food type')).toEqual(['', ...FOOD_TYPES])
    expect((field('Food type', 1) as unknown as HTMLSelectElement).options[0].textContent).toBe('None')
  })

  it('US-7-T-1 AC6 marks a shelf life that is not whole days of at least 1 as invalid', () => {
    render(<ReviewPage rows={[yogurt]} onBack={vi.fn()} />)
    const shelfLife = field('Shelf life (days)', 1)
    expect(shelfLife).toHaveAttribute('aria-invalid', 'false')
    for (const bad of ['0', '2.5', 'abc', '3651']) {
      fireEvent.change(shelfLife, { target: { value: bad } })
      expect(shelfLife).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByText('Enter whole days (1 to 3650).')).toBeVisible()
    }
    fireEvent.change(shelfLife, { target: { value: '5' } })
    expect(shelfLife).toHaveAttribute('aria-invalid', 'false')
    expect(screen.queryByText('Enter whole days (1 to 3650).')).not.toBeInTheDocument()
  })

  it('US-7-T-1 AC7 Remove deletes only that row', () => {
    render(<ReviewPage rows={[yogurt, peas, unfound]} onBack={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Remove row 2' }))
    expect(names()).toEqual(['Greek Yogurt', ''])
  })

  it('US-7-T-1 AC7 removing the last row shows Nothing to review with a way back', () => {
    const onBack = vi.fn()
    render(<ReviewPage rows={[yogurt]} onBack={onBack} />)
    fireEvent.click(screen.getByRole('button', { name: 'Remove row 1' }))
    expect(screen.getByText('Nothing to review.')).toBeVisible()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back to inventory' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('US-7-T-1 AC8 flags rows with no printed or opened date as No date', () => {
    render(<ReviewPage rows={[yogurt, peas]} onBack={vi.fn()} />)
    expect(screen.getAllByText('No date')).toHaveLength(2)
    fireEvent.change(field('Shelf life (days)', 1), { target: { value: '5' } })
    expect(screen.getAllByText('No date')).toHaveLength(2)
    fireEvent.change(field('Opened date', 1), { target: { value: '2026-11-20' } })
    expect(screen.getAllByText('No date')).toHaveLength(1)
  })

  it('US-7-T-1 AC9 lists undated rows first and moves a row when its date changes', () => {
    const a = { ...yogurt, name: 'A' }
    const b = { ...peas, name: 'B' }
    const c = { ...unfound, name: 'C' }
    render(<ReviewPage rows={[a, b, c]} onBack={vi.fn()} />)
    expect(names()).toEqual(['A', 'B', 'C'])
    fireEvent.change(field('Printed date', 2), { target: { value: '2026-12-01' } })
    expect(names()).toEqual(['A', 'C', 'B'])
    expect(within(bodyRows()[2]).queryByText('No date')).not.toBeInTheDocument()
    expect(within(bodyRows()[0]).getByText('No date')).toBeVisible()
    fireEvent.change(field('Printed date', 3), { target: { value: '' } })
    expect(names()).toEqual(['A', 'B', 'C'])
    expect(within(bodyRows()[1]).getByText('No date')).toBeVisible()
  })
})
