// The access token is kept in the browser until the tab or app closes, Log out, or a refused request (US-14-T-3).
// Token lives in sessionStorage so it survives in-tab reloads but clears when closed.
// Some browsers throw on storage access (private modes, storage disabled or full), so every
// call is wrapped: a failure just means "not saved", and sign-in still works until a reload.
const SAVED_TOKEN_KEY = 'fridgewatch.accessToken'

export function readSavedToken(): string | null {
  try {
    // An empty string counts as nothing saved.
    return sessionStorage.getItem(SAVED_TOKEN_KEY) || null
  } catch {
    return null
  }
}

export function saveToken(token: string): void {
  try {
    sessionStorage.setItem(SAVED_TOKEN_KEY, token)
    localStorage.removeItem(SAVED_TOKEN_KEY)
  } catch {
    // Not saved: the user stays signed in until the page reloads.
  }
}

// With `onlyIf`, the token is removed only if it is still that one: another tab may have
// signed in again and saved a newer token, which a refused old token must not wipe.
export function clearSavedToken(onlyIf?: string): void {
  try {
    if (onlyIf !== undefined && sessionStorage.getItem(SAVED_TOKEN_KEY) !== onlyIf) return
    sessionStorage.removeItem(SAVED_TOKEN_KEY)
    localStorage.removeItem(SAVED_TOKEN_KEY)
  } catch {
    // Storage cannot be reached, so nothing was saved there to clear.
  }
}
