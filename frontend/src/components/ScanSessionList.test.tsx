import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ScanSessionList, type ScannedRow } from './ScanSessionList'

describe('ScanSessionList', () => {
  const sampleRows: ScannedRow[] = [
    {
      id: 'row-1',
      barcode: '012345678905',
      name: 'Whole Milk',
      food_type: 'dairy',
      category: 'fridge',
      loading: false,
    },
    {
      id: 'row-2',
      barcode: '098765432109',
      name: 'Frozen Peas',
      food_type: 'vegetable',
      category: 'freezer',
      loading: false,
    },
    {
      id: 'row-3',
      barcode: '112233445566',
      name: 'Granola Bar',
      food_type: 'snack',
      category: 'unknown',
      loading: false,
    },
  ]

  it('US-9-T-4: AC 1 - renders rows in scan order showing barcode, product name, and location', () => {
    render(
      <ScanSessionList
        rows={sampleRows}
        onRemove={vi.fn()}
        onNameChange={vi.fn()}
        onAddBlank={vi.fn()}
      />
    )

    const listItems = screen.getAllByRole('listitem')
    expect(listItems).toHaveLength(3)

    expect(listItems[0]).toHaveTextContent('012345678905')
    expect(listItems[0]).toHaveTextContent('Whole Milk')
    expect(listItems[0]).toHaveTextContent(/fridge/i)

    expect(listItems[1]).toHaveTextContent('098765432109')
    expect(listItems[1]).toHaveTextContent('Frozen Peas')
    expect(listItems[1]).toHaveTextContent(/freezer/i)

    expect(listItems[2]).toHaveTextContent('112233445566')
    expect(listItems[2]).toHaveTextContent('Granola Bar')
    expect(listItems[2]).toHaveTextContent(/unknown/i)
  })

  it('US-9-T-4: AC 2 - row with failed lookup (blank name) retains barcode and focuses name field', () => {
    const unknownRow: ScannedRow[] = [
      {
        id: 'row-unknown',
        barcode: '999999999999',
        name: '',
        food_type: null,
        category: 'fridge',
        loading: false,
      },
    ]

    render(
      <ScanSessionList
        rows={unknownRow}
        onRemove={vi.fn()}
        onNameChange={vi.fn()}
        onAddBlank={vi.fn()}
      />
    )

    const row = screen.getByRole('listitem')
    expect(row).toHaveTextContent('999999999999')

    const nameInput = screen.getByRole('textbox', { name: /product name/i })
    expect(nameInput).toHaveValue('')
    expect(nameInput).toHaveFocus()
  })

  it('US-9-T-4: AC 6 - tapping remove on row 2 calls onRemove with row id', () => {
    const handleRemove = vi.fn()
    render(
      <ScanSessionList
        rows={sampleRows}
        onRemove={handleRemove}
        onNameChange={vi.fn()}
        onAddBlank={vi.fn()}
      />
    )

    const removeButtons = screen.getAllByRole('button', { name: /remove|delete/i })
    expect(removeButtons).toHaveLength(3)

    fireEvent.click(removeButtons[1])
    expect(handleRemove).toHaveBeenCalledWith('row-2')
  })

  it('US-9-T-4: AC 7 - tapping "Add item manually" calls onAddBlank', () => {
    const handleAddBlank = vi.fn()
    render(
      <ScanSessionList
        rows={sampleRows}
        onRemove={vi.fn()}
        onNameChange={vi.fn()}
        onAddBlank={handleAddBlank}
      />
    )

    const addManualButton = screen.getByRole('button', { name: /add item manually/i })
    fireEvent.click(addManualButton)

    expect(handleAddBlank).toHaveBeenCalledTimes(1)
  })
})
