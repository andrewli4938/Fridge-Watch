import { useEffect, useState } from 'react'

import { DeleteButton } from '@/components/DeleteButton'
import { MarkAsOpenedButton } from '@/components/MarkAsOpenedButton'
import { LogoutButton } from '@/components/LogoutButton'
import { InventoryList } from '@/pages/InventoryList'
import { Login } from '@/pages/Login'
import { createItem, fetchItems } from '@/api'
import { previewItems } from '@/data/previewItems'
import type { FoodItem, NewFoodItem } from '@/types/foodItem'

export function App() {
  const isPreview = import.meta.env.DEV && !import.meta.env.VITE_API_URL
  const [isLoggedIn, setIsLoggedIn] = useState(false)
  const [items, setItems] = useState<FoodItem[]>(isPreview ? previewItems : [])
  const [isLoading, setIsLoading] = useState(!isPreview)
  const [error, setError] = useState<string | null>(null)
  const [requestNumber, setRequestNumber] = useState(0)

  useEffect(() => {
    if (!isLoggedIn || isPreview) return
    const controller = new AbortController()

    fetchItems({ signal: controller.signal })
      .then(setItems)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted) {
          setError(cause instanceof Error ? cause.message : 'Could not load your food. Please try again.')
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    return () => controller.abort()
  }, [isLoggedIn, isPreview, requestNumber])

  if (!isLoggedIn) {
    return (
      <Login
        onSubmit={async () => {
          setIsLoggedIn(true)
        }}
      />
    )
  }

  return (
    <div>
      <header className="border-b bg-card/50">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-3 sm:px-8">
          <span className="text-sm font-semibold tracking-tight">FridgeWatch</span>
          <LogoutButton onLogout={() => setIsLoggedIn(false)} />
        </div>
      </header>
      <InventoryList
        items={items}
        onAddFood={async (newItem: NewFoodItem) => {
          if (isPreview) {
            setItems((currentItems) => [
              ...currentItems,
              {
                ...newItem,
                id: Math.max(0, ...currentItems.map((item) => item.id)) + 1,
                effective_expiration_date: newItem.printed_expiration_date,
                status: 'unknown',
              },
            ])
            return
          }

          const createdItem = await createItem(newItem)
          setItems((currentItems) => [...currentItems, createdItem])
        }}
        isLoading={isLoading}
        error={error}
        isPreview={isPreview}
        onRetry={() => {
          setIsLoading(true)
          setError(null)
          setRequestNumber((value) => value + 1)
        }}
        renderItemAction={(item) => (
          <div className="flex flex-wrap items-start gap-2">
            {item.category !== 'freezer' && (
              <MarkAsOpenedButton
                item={item}
                isPreview={isPreview}
                onUpdated={(updated) => {
                  setItems((current) => current.map((existing) => existing.id === updated.id ? updated : existing))
                }}
              />
            )}
            {!isPreview && (
              <DeleteButton
                itemId={item.id}
                onDeleted={(deletedId) => {
                  setItems((current) => current.filter((existing) => existing.id !== deletedId))
                }}
              />
            )}
          </div>
        )}
      />
    </div>
  )
}
