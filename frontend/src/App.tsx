import { useCallback, useEffect, useState } from 'react'

import { DeleteButton } from '@/components/DeleteButton'
import { EditFoodDialog } from '@/components/EditFoodDialog'
import { MarkAsOpenedButton } from '@/components/MarkAsOpenedButton'
import { AccountMenu } from '@/components/AccountMenu'
import { InventoryList } from '@/pages/InventoryList'
import { Login } from '@/pages/Login'
import { Register } from '@/pages/Register'
import { ReviewPage } from '@/pages/ReviewPage'
import { ScannerPage, type HandoffRow } from '@/pages/ScannerPage'
import { Welcome } from '@/pages/Welcome'
import { Button } from '@/components/ui/Button'
import { AddToHomeScreenHint } from '@/components/AddToHomeScreenHint'
import { UnauthorizedError, createCategory, createItem, createItemsBatch, deleteCategory, fetchCategories, fetchCurrentUser, fetchItems, googleSignIn, loginUser, registerUser, updateItem } from '@/api'
import { previewItems } from '@/data/previewItems'
import { clearSavedToken, readSavedToken, saveToken } from '@/lib/savedToken'
import { shouldShowAddToHomeScreenHint } from '@/lib/shouldShowAddToHomeScreenHint'
import type { CustomCategory, FoodCategory, FoodItem, NewFoodItem, UpdateFoodItem } from '@/types/foodItem'

function isStandaloneMode() {
  const safariNavigator = navigator as Navigator & { standalone?: boolean }
  return Boolean(safariNavigator.standalone) || window.matchMedia?.('(display-mode: standalone)').matches === true
}

export function App() {
  const isPreview = import.meta.env.DEV && !import.meta.env.VITE_API_URL
  // The Google button's flag (US-1-T-15): it shows only when a client ID is configured.
  const googleClientId = isPreview ? '' : (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? '')
  const showInstallHint = shouldShowAddToHomeScreenHint(navigator.userAgent, isStandaloneMode())
  const [isInstallHintDismissed, setIsInstallHintDismissed] = useState(false)
  // The access token from sign-in, saved in the browser until Log out or a refused request
  // (US-1-T-12). A saved token signs the user straight back in when the page reloads.
  const [token, setToken] = useState<string | null>(() => (isPreview ? null : readSavedToken()))
  const [isLoggedIn, setIsLoggedIn] = useState(token !== null)
  const [items, setItems] = useState<FoodItem[]>(isPreview ? previewItems : [])
  const [categories, setCategories] = useState<CustomCategory[]>([])
  const [currentUserName, setCurrentUserName] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(!isPreview)
  const [error, setError] = useState<string | null>(null)
  const [requestNumber, setRequestNumber] = useState(0)
  // Which logged-out screen to show, and what to carry back to login after registering.
  const [view, setView] = useState<'welcome' | 'login' | 'register'>('welcome')
  const [notice, setNotice] = useState<string | null>(null)
  const [prefillEmail, setPrefillEmail] = useState('')
  // Which signed-in screen to show, and the rows the scanner handed to the review screen.
  const [screen, setScreen] = useState<'inventory' | 'scanner' | 'review'>('inventory')
  const [reviewRows, setReviewRows] = useState<HandoffRow[]>([])
  const [editingItem, setEditingItem] = useState<FoodItem | null>(null)
  // Every request of this sign-in gets session.signal; signing out cancels them all, so a reply
  // that arrives late can never change the next user's screen or sign them out.
  const [session, setSession] = useState(() => new AbortController())

  // The one way to sign out: "Log out" passes no notice, a refused request passes one.
  const signOut = useCallback((loginNotice: string | null) => {
    session.abort()
    setSession(new AbortController())
    // Forget the saved sign-in so a reload shows login. "Log out" always forgets it; a refused
    // request forgets only this tab's token, never a newer one another tab has saved since.
    if (loginNotice === null) clearSavedToken()
    else if (token !== null) clearSavedToken(token)
    setToken(null)
    setIsLoggedIn(false)
    // Clear the food so the next account to sign in never sees this one's.
    setItems(isPreview ? previewItems : [])
    setCategories([])
    setCurrentUserName(null)
    setReviewRows([])
    setEditingItem(null)
    setError(null)
    setScreen('inventory')
    // Both "Log out" and an unauthorized (401) response return to the welcome page
    // and clear the active session (US-14-T-3, docs/planning/sprint4-plan.txt).
    setView('welcome')
    setNotice(loginNotice)
  }, [isPreview, session, token])
  // The server refused the token (expired or invalid), so the user must sign in again.
  const handleUnauthorized = useCallback(() => signOut('Please log in again.'), [signOut])

  // What every successful sign-in does, email or Google. Preview mode signs in without a token.
  const finishSignIn = (newToken: string | null) => {
    if (newToken !== null) {
      saveToken(newToken)
      setToken(newToken)
    }
    // The "Account created" notice is only for the sign-in right after registering.
    setNotice(null)
    setPrefillEmail('')
    // Show the loading state, not an empty fridge, until this account's food arrives.
    if (newToken !== null) setIsLoading(true)
    setIsLoggedIn(true)
  }
  // Google gives the same kind of token as email sign-in, so it is saved the same way.
  // A refused sign-in throws here, and the page shows the message.
  const handleGoogleCredential = async (credential: string) => finishSignIn(await googleSignIn(credential))

  useEffect(() => {
    if (!isLoggedIn || isPreview) return
    const controller = new AbortController()

    fetchItems({ signal: controller.signal, token: token ?? undefined })
      .then(async (loadedItems) => {
        if (controller.signal.aborted) return
        setItems(loadedItems)
        const loadedCategories = await fetchCategories({ signal: controller.signal, token: token ?? undefined })
        if (!controller.signal.aborted) setCategories(loadedCategories)
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        if (cause instanceof UnauthorizedError) {
          controller.abort()
          handleUnauthorized()
        }
        else setError(cause instanceof Error ? cause.message : 'Could not load your food. Please try again.')
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false)
      })

    fetchCurrentUser({ signal: controller.signal, token: token ?? undefined })
      .then((user) => {
        if (!controller.signal.aborted) setCurrentUserName(user.name)
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        if (cause instanceof UnauthorizedError) {
          controller.abort()
          handleUnauthorized()
        }
      })

    return () => controller.abort()
  }, [isLoggedIn, isPreview, requestNumber, token, handleUnauthorized])

  // "Back to welcome" on sign-in or create account; a notice like "Account created" is not carried back.
  const showWelcome = () => {
    setNotice(null)
    setView('welcome')
  }

  if (!isLoggedIn && view === 'register') {
    return (
      <Register
        onSubmit={async (email, password, name) => {
          // Registering does not sign the user in; they sign in on the login page next.
          const user = await registerUser(email, password, name)
          setPrefillEmail(user.email)
          setNotice('Account created. Sign in to continue.')
          setView('login')
        }}
        onBackToLogin={() => setView('login')}
        onBack={showWelcome}
        googleClientId={googleClientId || undefined}
        onGoogleCredential={handleGoogleCredential}
      />
    )
  }

  if (!isLoggedIn && view === 'welcome') {
    return (
      <Welcome
        onSignIn={() => setView('login')}
        onCreateAccount={() => setView('register')}
      />
    )
  }

  if (!isLoggedIn) {
    return (
      <Login
        onSubmit={async (email, password) => {
          // Preview mode has no server, so it signs in without a token.
          // A refused sign-in throws here, and Login shows the message.
          finishSignIn(isPreview ? null : await loginUser(email, password))
        }}
        onCreateAccount={() => {
          setNotice(null)
          setView('register')
        }}
        onBack={showWelcome}
        notice={notice}
        initialEmail={prefillEmail}
        googleClientId={googleClientId || undefined}
        onGoogleCredential={handleGoogleCredential}
      />
    )
  }

  return (
    <div>
      <header className="border-b bg-card/50">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-3 sm:px-8">
          <div className="flex items-center gap-3">
            <img src="/logo.svg" alt="" className="h-12 w-auto rounded-md" />
            <span className="text-xl font-semibold tracking-tight sm:text-2xl">FridgeWatch</span>
          </div>
          <div className="flex items-center gap-2">
            <AccountMenu onLogout={() => signOut(null)} />
          </div>
        </div>
      </header>
      {screen === 'scanner' && (
        <>
          <div className="mx-auto max-w-md px-4 pt-4">
            <Button variant="outline" size="sm" onClick={() => setScreen('inventory')}>Back to inventory</Button>
          </div>
          <ScannerPage
            token={token ?? undefined}
            signal={session.signal}
            categories={categories}
            onUnauthorized={handleUnauthorized}
            onReview={(rows) => {
              setReviewRows(rows)
              setScreen('review')
            }}
          />
        </>
      )}
      {screen === 'review' && (
        <ReviewPage
          rows={reviewRows}
          categories={categories}
          onBack={() => setScreen('inventory')}
          onSave={async (batch) => {
            // A failed save throws here, and ReviewPage shows the message and keeps the edits.
            // A refused token instead returns to login, and the reviewed rows are discarded.
            const { signal } = session
            try {
              const created = await createItemsBatch(batch, { token: token ?? undefined, signal })
              if (signal.aborted) return
              setItems((current) => [...current, ...created])
              setScreen('inventory')
            } catch (cause) {
              // Cancelled by signing out: this sign-in is over, so do nothing.
              if (signal.aborted) return
              if (cause instanceof UnauthorizedError) return handleUnauthorized()
              throw cause
            }
          }}
        />
      )}
      {screen === 'inventory' && (
        <>
          <AddToHomeScreenHint
            visible={showInstallHint && !isInstallHintDismissed}
            onDismiss={() => setIsInstallHintDismissed(true)}
          />
          <InventoryList
          items={items}
          categories={categories}
          userName={currentUserName}
          onScanFood={() => setScreen('scanner')}
          onCreateCategory={async (name: string, parent: FoodCategory) => {
            if (isPreview) {
              setCategories((current) => [
                ...current,
                { id: Math.max(0, ...current.map((cat) => cat.id)) + 1, name, parent },
              ])
              return
            }

            const { signal } = session
            try {
              const created = await createCategory(name, parent, { token: token ?? undefined, signal })
              if (signal.aborted) return
              setCategories((current) => [...current, created])
            } catch (cause) {
              if (signal.aborted) return
              if (cause instanceof UnauthorizedError) return handleUnauthorized()
              throw cause
            }
          }}
          onDeleteCategory={async (categoryId: number) => {
            if (isPreview) {
              setCategories((current) => current.filter((cat) => cat.id !== categoryId))
              setItems((current) => current.map((item) => (item.category_id === categoryId ? { ...item, category_id: null } : item)))
              return
            }

            const { signal } = session
            try {
              await deleteCategory(categoryId, { token: token ?? undefined, signal })
              if (signal.aborted) return
              setCategories((current) => current.filter((cat) => cat.id !== categoryId))
              setItems((current) => current.map((item) => (item.category_id === categoryId ? { ...item, category_id: null } : item)))
            } catch (cause) {
              if (signal.aborted) return
              if (cause instanceof UnauthorizedError) return handleUnauthorized()
              throw cause
            }
          }}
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

            const { signal } = session
            try {
              const createdItem = await createItem(newItem, { token: token ?? undefined, signal })
              if (signal.aborted) return
              setItems((currentItems) => [...currentItems, createdItem])
            } catch (cause) {
              if (signal.aborted) return
              // Other failures throw on, and the add-food dialog shows the message.
              if (cause instanceof UnauthorizedError) return handleUnauthorized()
              throw cause
            }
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
              <Button variant="outline" size="sm" onClick={() => setEditingItem(item)}>
                Edit
              </Button>
              {item.category !== 'freezer' && (
                <MarkAsOpenedButton
                  item={item}
                  token={token ?? undefined}
                  isPreview={isPreview}
                  signal={session.signal}
                  onUnauthorized={handleUnauthorized}
                  onUpdated={(updated) => {
                    setItems((current) => current.map((existing) => existing.id === updated.id ? updated : existing))
                  }}
                />
              )}
              {!isPreview && (
                <DeleteButton
                  itemId={item.id}
                  token={token ?? undefined}
                  signal={session.signal}
                  onUnauthorized={handleUnauthorized}
                  onDeleted={(deletedId) => {
                    setItems((current) => current.filter((existing) => existing.id !== deletedId))
                  }}
                />
              )}
            </div>
          )}
          />
          {editingItem && (
            <EditFoodDialog
              item={editingItem}
              categories={categories}
              onClose={() => setEditingItem(null)}
              onSubmit={async (changes: UpdateFoodItem) => {
                if (isPreview) {
                  const updated = {
                    ...editingItem,
                    ...changes,
                    effective_expiration_date: changes.expiration_override_date
                      ?? changes.printed_expiration_date
                      ?? null,
                    status: 'unknown' as const,
                  }
                  setItems((current) => current.map((item) => item.id === updated.id ? updated : item))
                  return
                }

                const { signal } = session
                try {
                  const updated = await updateItem(editingItem.id, changes, {
                    token: token ?? undefined,
                    signal,
                  })
                  if (signal.aborted) return
                  setItems((current) => current.map((item) => item.id === updated.id ? updated : item))
                } catch (cause) {
                  if (signal.aborted) return
                  if (cause instanceof UnauthorizedError) return handleUnauthorized()
                  throw cause
                }
              }}
            />
          )}
        </>
      )}
    </div>
  )
}
