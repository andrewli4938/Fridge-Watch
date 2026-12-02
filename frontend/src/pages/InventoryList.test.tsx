import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { InventoryList } from '@/pages/InventoryList'
import type { CustomCategory } from '@/types/foodItem'

describe('InventoryList category ordering (#140)', () => {
  afterEach(() => {
    cleanup()
  })

  it('orders custom categories directly under their parent from oldest to newest', () => {
    const categories: CustomCategory[] = [
      { id: 4, name: 'Meal prep', parent: 'freezer' },
      { id: 3, name: 'Produce bin', parent: 'fridge' },
      { id: 2, name: 'Ice cream', parent: 'freezer' },
      { id: 1, name: 'Cheese drawer', parent: 'fridge' },
    ]

    render(<InventoryList items={[]} categories={categories} />)

    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
      'Fridge',
      'Cheese drawer',
      'Produce bin',
      'Freezer',
      'Ice cream',
      'Meal prep',
    ])
  })

  it('places a newly created category directly under its parent after existing ones', async () => {
    let nextId = 3
    const initial: CustomCategory[] = [
      { id: 1, name: 'Cheese drawer', parent: 'fridge' },
      { id: 2, name: 'Ice cream', parent: 'freezer' },
    ]
    const onCreateCategory = vi.fn(async (name: string, parent: 'fridge' | 'freezer') => {
      initial.push({ id: nextId++, name, parent })
    })

    const { rerender } = render(
      <InventoryList items={[]} categories={[...initial]} onCreateCategory={onCreateCategory} />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'New category' }))
    fireEvent.change(screen.getByLabelText('Category name'), { target: { value: 'Drinks shelf' } })
    fireEvent.change(screen.getByLabelText('Parent location'), { target: { value: 'fridge' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create category' }))

    await waitFor(() => expect(onCreateCategory).toHaveBeenCalledWith('Drinks shelf', 'fridge'))
    rerender(<InventoryList items={[]} categories={[...initial]} onCreateCategory={onCreateCategory} />)

    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
      'Fridge',
      'Cheese drawer',
      'Drinks shelf',
      'Freezer',
      'Ice cream',
    ])
  })
})
