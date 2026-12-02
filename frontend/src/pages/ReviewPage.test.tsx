import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ReviewPage } from '@/pages/ReviewPage'
import type { HandoffRow } from '@/pages/ScannerPage'
import { FOOD_TYPES } from '@/types/foodItem'

const yogurt: HandoffRow = { barcode: '111', name: 'Greek Yogurt', category: 'fridge', food_type: 'dairy' }
const peas: HandoffRow = { barcode: '222', name: 'Peas', category: 'freezer', food_type: null }
const unfound: HandoffRow = { barcode: '333', name: '', category: 'fridge', food_type: null }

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
    render(<ReviewPage rows={[yogurt, peas]} onBack={vi.fn()} onSave={vi.fn()} />)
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
    render(<ReviewPage rows={[unfound]} onBack={vi.fn()} onSave={vi.fn()} />)
    expect(field('Name', 1).value).toBe('')
    const foodType = field('Food type', 1) as unknown as HTMLSelectElement
    expect(foodType.value).toBe('')
    expect(foodType.selectedOptions[0].textContent).toBe('None')
  })

  it('US-7-T-1 AC10 Back to inventory calls onBack', () => {
    const onBack = vi.fn()
    render(<ReviewPage rows={[yogurt]} onBack={onBack} onSave={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Back to inventory' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('US-7-T-1 AC4 edits each field on one row and leaves the other rows unchanged', () => {
    render(<ReviewPage rows={[yogurt, peas, unfound]} onBack={vi.fn()} onSave={vi.fn()} />)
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
    expect(field('Location', 3).value).toBe('fridge')
    expect(field('Printed date', 3).value).toBe('')
  })

  it('US-7-T-1 AC5 location and food type offer only the allowed values', () => {
    render(<ReviewPage rows={[yogurt]} onBack={vi.fn()} onSave={vi.fn()} />)
    const optionValues = (label: string) =>
      Array.from((field(label, 1) as unknown as HTMLSelectElement).options).map((option) => option.value)
    expect(optionValues('Location')).toEqual(['fridge', 'freezer'])
    expect(optionValues('Food type')).toEqual(['', ...FOOD_TYPES])
    expect((field('Food type', 1) as unknown as HTMLSelectElement).options[0].textContent).toBe('None')
  })

  it('US-7-T-1 AC6 marks a shelf life that is not whole days of at least 1 as invalid', () => {
    render(<ReviewPage rows={[yogurt]} onBack={vi.fn()} onSave={vi.fn()} />)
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
    render(<ReviewPage rows={[yogurt, peas, unfound]} onBack={vi.fn()} onSave={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Remove row 2' }))
    expect(names()).toEqual(['Greek Yogurt', ''])
  })

  it('US-7-T-1 AC7 removing the last row shows Nothing to review with a way back', () => {
    const onBack = vi.fn()
    render(<ReviewPage rows={[yogurt]} onBack={onBack} onSave={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Remove row 1' }))
    expect(screen.getByText('Nothing to review.')).toBeVisible()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Back to inventory' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('US-7-T-1 AC8 flags rows with no printed or opened date as No date', () => {
    render(<ReviewPage rows={[yogurt, peas]} onBack={vi.fn()} onSave={vi.fn()} />)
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
    render(<ReviewPage rows={[a, b, c]} onBack={vi.fn()} onSave={vi.fn()} />)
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

describe('ReviewPage saving (US-7-T-2)', () => {
  afterEach(cleanup)

  it('US-7-T-2 AC4 Save all calls onSave once with every row as a batch item', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<ReviewPage rows={[{ ...yogurt, name: ' Greek Yogurt ' }, peas]} onBack={vi.fn()} onSave={onSave} />)
    fireEvent.change(field('Printed date', 1), { target: { value: '2026-12-01' } })
    // Row 1 is now dated, so it moved to row 2.
    fireEvent.change(field('Shelf life (days)', 1), { target: { value: '7' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save all' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    expect(onSave).toHaveBeenCalledWith([
      {
        name: 'Greek Yogurt', category: 'fridge', food_type: 'dairy', barcode: '111',
        printed_expiration_date: '2026-12-01', opened_date: null, shelf_life_days: null, quantity: 1,
      },
      {
        name: 'Peas', category: 'freezer', food_type: null, barcode: '222',
        printed_expiration_date: null, opened_date: null, shelf_life_days: 7, quantity: 1,
      },
    ])
  })

  it('US-7-T-2 AC1 quantity starts at 1 and steps within 1 to 99', () => {
    render(<ReviewPage rows={[yogurt, peas]} onBack={vi.fn()} onSave={vi.fn()} />)
    const quantity = () => screen.getByLabelText('Quantity for row 1')
    const decrease = screen.getByRole('button', { name: 'Decrease quantity for row 1' })
    const increase = screen.getByRole('button', { name: 'Increase quantity for row 1' })
    expect(quantity()).toHaveTextContent('1')
    expect(decrease).toBeDisabled()
    fireEvent.click(increase)
    expect(quantity()).toHaveTextContent('2')
    expect(decrease).toBeEnabled()
    fireEvent.click(decrease)
    expect(quantity()).toHaveTextContent('1')
    for (let i = 0; i < 98; i += 1) fireEvent.click(increase)
    expect(quantity()).toHaveTextContent('99')
    expect(increase).toBeDisabled()
    expect(screen.getByLabelText('Quantity for row 2')).toHaveTextContent('1')
  })

  it('US-7-T-2 AC2 blocks saving while a name is blank and marks that row', () => {
    render(<ReviewPage rows={[yogurt, unfound]} onBack={vi.fn()} onSave={vi.fn()} />)
    const save = screen.getByRole('button', { name: 'Save all' })
    expect(save).toBeDisabled()
    expect(screen.getByText('Give every row a name before saving.')).toBeVisible()
    expect(field('Name', 2)).toHaveAttribute('aria-invalid', 'true')
    expect(field('Name', 1)).toHaveAttribute('aria-invalid', 'false')
    fireEvent.change(field('Name', 2), { target: { value: '   ' } })
    expect(save).toBeDisabled()
    fireEvent.change(field('Name', 2), { target: { value: 'Mystery jam' } })
    expect(save).toBeEnabled()
    expect(field('Name', 2)).toHaveAttribute('aria-invalid', 'false')
    expect(screen.queryByText('Give every row a name before saving.')).not.toBeInTheDocument()
  })

  it('US-7-T-2 AC3 blocks saving while a shelf life is invalid', () => {
    render(<ReviewPage rows={[yogurt]} onBack={vi.fn()} onSave={vi.fn()} />)
    const save = screen.getByRole('button', { name: 'Save all' })
    expect(save).toBeEnabled()
    fireEvent.change(field('Shelf life (days)', 1), { target: { value: '2.5' } })
    expect(save).toBeDisabled()
    expect(screen.getByText('Fix the shelf life on every row before saving.')).toBeVisible()
    fireEvent.change(field('Shelf life (days)', 1), { target: { value: '5' } })
    expect(save).toBeEnabled()
  })

  it('US-7-T-2 AC8 hides Save all when no rows are left', () => {
    render(<ReviewPage rows={[yogurt]} onBack={vi.fn()} onSave={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Remove row 1' }))
    expect(screen.queryByRole('button', { name: 'Save all' })).not.toBeInTheDocument()
  })

  it('US-7-T-2 AC6 a failed save keeps every edit and shows the error', async () => {
    const onSave = vi.fn().mockRejectedValue(new Error('Please sign in again to save your food.'))
    render(<ReviewPage rows={[yogurt, peas]} onBack={vi.fn()} onSave={onSave} />)
    fireEvent.change(field('Name', 1), { target: { value: 'Plain yogurt' } })
    fireEvent.change(field('Shelf life (days)', 2), { target: { value: '30' } })
    fireEvent.click(screen.getByRole('button', { name: 'Increase quantity for row 2' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save all' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Please sign in again to save your food.')
    expect(names()).toEqual(['Plain yogurt', 'Peas'])
    expect(field('Shelf life (days)', 2).value).toBe('30')
    expect(screen.getByLabelText('Quantity for row 2')).toHaveTextContent('2')
    expect(screen.getByRole('button', { name: 'Save all' })).toBeEnabled()
  })

  it('US-7-T-2 AC6 shows the general message when the error has none', async () => {
    render(<ReviewPage rows={[yogurt]} onBack={vi.fn()} onSave={vi.fn().mockRejectedValue('oops')} />)
    fireEvent.click(screen.getByRole('button', { name: 'Save all' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save your food. Please try again.')
  })

  it('US-7-T-2 AC7 disables Save all while saving so it is sent once', async () => {
    let finish!: () => void
    const onSave = vi.fn(() => new Promise<void>((resolve) => { finish = resolve }))
    render(<ReviewPage rows={[yogurt]} onBack={vi.fn()} onSave={onSave} />)
    fireEvent.click(screen.getByRole('button', { name: 'Save all' }))
    const saving = screen.getByRole('button', { name: 'Saving…' })
    expect(saving).toBeDisabled()
    fireEvent.click(saving)
    expect(onSave).toHaveBeenCalledTimes(1)
    await act(async () => { finish() })
    expect(screen.getByRole('button', { name: 'Save all' })).toBeEnabled()
  })

  it('US-7-T-2 AC7 locks the rows and Back while saving, and unlocks them if the save fails', async () => {
    let fail!: () => void
    const onSave = vi.fn(() => new Promise<void>((_, reject) => { fail = () => reject(new Error('Could not save your food. Please try again.')) }))
    render(<ReviewPage rows={[yogurt, peas]} onBack={vi.fn()} onSave={onSave} />)
    fireEvent.click(screen.getByRole('button', { name: 'Save all' }))
    expect(field('Name', 1)).toBeDisabled()
    expect(field('Shelf life (days)', 2)).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Remove row 1' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Increase quantity for row 1' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Back to inventory' })).toBeDisabled()
    await act(async () => { fail() })
    expect(field('Name', 1)).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Remove row 1' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Back to inventory' })).toBeEnabled()
  })
})

describe('ReviewPage bulk edits (US-7-T-3)', () => {
  afterEach(cleanup)

  const bar = () => screen.queryByText(/\d+ selected$/)
  const select = (row: number) => fireEvent.click(screen.getByRole('checkbox', { name: `Select row ${row}` }))

  it('US-7-T-3 AC1 shows the bulk bar with the count only while rows are selected', () => {
    render(<ReviewPage rows={[yogurt, peas, unfound]} onBack={vi.fn()} onSave={vi.fn()} />)
    expect(bar()).not.toBeInTheDocument()
    select(1)
    select(3)
    expect(screen.getByText('2 selected')).toBeVisible()
    select(1)
    expect(screen.getByText('1 selected')).toBeVisible()
    select(3)
    expect(bar()).not.toBeInTheDocument()
  })

  it('US-7-T-3 AC2 Select all and Clear selection', () => {
    render(<ReviewPage rows={[yogurt, peas, unfound]} onBack={vi.fn()} onSave={vi.fn()} />)
    const selectAll = screen.getByRole('checkbox', { name: 'Select all' })
    fireEvent.click(selectAll)
    expect(screen.getByText('3 selected')).toBeVisible()
    expect(selectAll).toBeChecked()
    for (const row of [1, 2, 3]) expect(screen.getByRole('checkbox', { name: `Select row ${row}` })).toBeChecked()
    fireEvent.click(selectAll)
    expect(bar()).not.toBeInTheDocument()
    select(2)
    expect(selectAll).not.toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }))
    expect(bar()).not.toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: 'Select row 2' })).not.toBeChecked()
  })

  it('US-7-T-3 AC7 removing a selected row lowers the count', () => {
    render(<ReviewPage rows={[yogurt, peas, unfound]} onBack={vi.fn()} onSave={vi.fn()} />)
    select(1)
    select(2)
    fireEvent.click(screen.getByRole('button', { name: 'Remove row 1' }))
    expect(screen.getByText('1 selected')).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Remove row 1' }))
    expect(bar()).not.toBeInTheDocument()
  })

  function bulk(label: string, value: string, apply: string) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
    fireEvent.click(screen.getByRole('button', { name: apply }))
  }

  it('US-7-T-3 AC3 applies a location to the selected rows only', () => {
    render(<ReviewPage rows={[yogurt, peas, unfound]} onBack={vi.fn()} onSave={vi.fn()} />)
    select(1)
    select(3)
    bulk('Set location', 'freezer', 'Apply location')
    expect([1, 2, 3].map((row) => field('Location', row).value)).toEqual(['freezer', 'freezer', 'freezer'])
    bulk('Set location', 'fridge', 'Apply location')
    expect([1, 2, 3].map((row) => field('Location', row).value)).toEqual(['fridge', 'freezer', 'fridge'])
  })

  it('US-7-T-3 AC4 applies a food type, including None, to the selected rows only', () => {
    render(<ReviewPage rows={[yogurt, peas, unfound]} onBack={vi.fn()} onSave={vi.fn()} />)
    select(2)
    select(3)
    bulk('Set food type', 'produce', 'Apply food type')
    expect([1, 2, 3].map((row) => field('Food type', row).value)).toEqual(['dairy', 'produce', 'produce'])
    select(1)
    bulk('Set food type', 'none', 'Apply food type')
    expect([1, 2, 3].map((row) => field('Food type', row).value)).toEqual(['', '', ''])
  })

  it('US-7-T-3 AC5 applies an opened date, clears No date, and keeps the rows selected', () => {
    render(<ReviewPage rows={[yogurt, peas, unfound]} onBack={vi.fn()} onSave={vi.fn()} />)
    select(1)
    select(2)
    bulk('Set opened date', '2026-11-20', 'Apply opened date')
    // The two dated rows move below the undated one, in scan order.
    expect(names()).toEqual(['', 'Greek Yogurt', 'Peas'])
    expect([1, 2, 3].map((row) => field('Opened date', row).value)).toEqual(['', '2026-11-20', '2026-11-20'])
    expect(screen.getAllByText('No date')).toHaveLength(1)
    expect(within(bodyRows()[0]).getByText('No date')).toBeVisible()
    expect(screen.getByText('2 selected')).toBeVisible()
    expect(screen.getByRole('checkbox', { name: 'Select row 1' })).not.toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Select row 2' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Select row 3' })).toBeChecked()
  })

  it('US-7-T-3 AC6 each Apply is disabled until its field has a value', () => {
    render(<ReviewPage rows={[yogurt]} onBack={vi.fn()} onSave={vi.fn()} />)
    select(1)
    for (const [label, value, apply] of [
      ['Set location', 'fridge', 'Apply location'],
      ['Set food type', 'none', 'Apply food type'],
      ['Set opened date', '2026-11-20', 'Apply opened date'],
    ]) {
      expect(screen.getByRole('button', { name: apply })).toBeDisabled()
      fireEvent.change(screen.getByLabelText(label), { target: { value } })
      expect(screen.getByRole('button', { name: apply })).toBeEnabled()
    }
  })

  it('US-7-T-3 AC8 locks selection and the bulk-action bar while Save all is in progress', async () => {
    let finish!: () => void
    const onSave = vi.fn(() => new Promise<void>((resolve) => { finish = resolve }))
    render(<ReviewPage rows={[yogurt, peas]} onBack={vi.fn()} onSave={onSave} />)
    select(1)
    fireEvent.change(screen.getByLabelText('Set location'), { target: { value: 'freezer' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save all' }))
    expect(screen.getByRole('checkbox', { name: 'Select all' })).toBeDisabled()
    expect(screen.getByRole('checkbox', { name: 'Select row 2' })).toBeDisabled()
    expect(screen.getByLabelText('Set location')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Apply location' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Clear selection' })).toBeDisabled()
    await act(async () => { finish() })
  })

  it('US-7-T-3 AC8 Save all sends the bulk-applied values', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(<ReviewPage rows={[yogurt, peas]} onBack={vi.fn()} onSave={onSave} />)
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select all' }))
    bulk('Set location', 'fridge', 'Apply location')
    bulk('Set food type', 'other', 'Apply food type')
    bulk('Set opened date', '2026-11-20', 'Apply opened date')
    fireEvent.click(screen.getByRole('button', { name: 'Save all' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    const sent = onSave.mock.calls[0][0] as { category: string; food_type: string | null; opened_date: string | null }[]
    expect(sent.map(({ category, food_type, opened_date }) => ({ category, food_type, opened_date }))).toEqual([
      { category: 'fridge', food_type: 'other', opened_date: '2026-11-20' },
      { category: 'fridge', food_type: 'other', opened_date: '2026-11-20' },
    ])
  })

  it('US-15-T-1 AC5 row and bulk location selects offer only fridge and freezer', () => {
    render(<ReviewPage rows={[yogurt]} onBack={vi.fn()} onSave={vi.fn()} />)
    select(1)
    const rowLocationValues = Array.from(
      (field('Location', 1) as unknown as HTMLSelectElement).options,
    ).map((option) => option.value)
    const bulkLocationValues = Array.from(
      (screen.getByLabelText('Set location') as HTMLSelectElement).options,
    ).map((option) => option.value)

    expect(rowLocationValues).toEqual(['fridge', 'freezer'])
    expect(bulkLocationValues).toEqual(['', 'fridge', 'freezer'])
  })

  it('US-15-T-2 AC6 includes custom categories in row and bulk selects and submits category_id', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined)
    render(
      <ReviewPage
        rows={[yogurt]}
        categories={[{ id: 9, name: 'Deep Freeze', parent: 'freezer' }]}
        onBack={vi.fn()}
        onSave={onSave}
      />,
    )

    fireEvent.change(field('Location', 1), { target: { value: 'custom:9' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save all' }))
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1))
    expect(onSave.mock.calls[0][0][0]).toMatchObject({ category: 'freezer', category_id: 9 })
  })
})
