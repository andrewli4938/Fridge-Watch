import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { EditFoodDialog } from '@/components/EditFoodDialog'
import type { FoodItem } from '@/types/foodItem'

const item: FoodItem = {
  id: 7,
  name: 'Greek yogurt',
  category: 'fridge',
  category_id: 4,
  food_type: 'dairy',
  barcode: '123',
  printed_expiration_date: '2026-12-10',
  opened_date: '2026-12-01',
  shelf_life_days: 5,
  expiration_override_date: '2026-12-08',
  effective_expiration_date: '2026-12-08',
  status: 'fresh',
}

describe('EditFoodDialog', () => {
  it('US-4-T-1 AC1 prefills editable values and cancel does not submit', () => {
    const onClose = vi.fn()
    const onSubmit = vi.fn()
    render(
      <EditFoodDialog
        item={item}
        categories={[{ id: 4, name: 'Breakfast', parent: 'fridge' }]}
        onClose={onClose}
        onSubmit={onSubmit}
      />,
    )

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByLabelText('Food name')).toHaveValue('Greek yogurt')
    expect(within(dialog).getByLabelText('Storage location')).toHaveValue('custom:4')
    expect(within(dialog).getByLabelText('Food type (optional)')).toHaveValue('dairy')
    expect(within(dialog).getByLabelText('Printed expiration date (optional)')).toHaveValue('2026-12-10')
    expect(within(dialog).getByLabelText('Opened date (optional)')).toHaveValue('2026-12-01')
    expect(within(dialog).getByLabelText('Shelf life after opening (optional)')).toHaveValue(5)
    expect(within(dialog).getByLabelText('Manual expiration date (optional)')).toHaveValue('2026-12-08')

    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    expect(onClose).toHaveBeenCalledOnce()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('US-4-T-1 AC4 keeps edits and shows an error after one pending save fails', async () => {
    let rejectSave!: (reason: Error) => void
    const pendingSave = new Promise<void>((_resolve, reject) => { rejectSave = reject })
    const onSubmit = vi.fn(() => pendingSave)
    render(<EditFoodDialog item={item} onClose={vi.fn()} onSubmit={onSubmit} />)
    const dialog = screen.getByRole('dialog')
    const name = within(dialog).getByLabelText('Food name')
    fireEvent.change(name, { target: { value: 'Vanilla yogurt' } })

    const save = within(dialog).getByRole('button', { name: 'Save changes' })
    fireEvent.click(save)
    expect(save).toBeDisabled()
    fireEvent.click(save)
    expect(onSubmit).toHaveBeenCalledOnce()
    rejectSave(new Error('Could not save changes. Please try again.'))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('Could not save changes. Please try again.')
    expect(name).toHaveValue('Vanilla yogurt')
    await waitFor(() => expect(save).toBeEnabled())
  })
})
