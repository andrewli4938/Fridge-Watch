import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { clearSavedToken, readSavedToken, saveToken } from '@/lib/savedToken'

const KEY = 'fridgewatch.accessToken'

describe('savedToken (US-14-T-3)', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    sessionStorage.clear()
    localStorage.clear()
  })

  it('US-14-T-3 AC1 saveToken stores token in sessionStorage, clears legacy localStorage, and readSavedToken reads it back', () => {
    localStorage.setItem(KEY, 'legacy-token')
    saveToken('session-abc')

    expect(readSavedToken()).toBe('session-abc')
    expect(sessionStorage.getItem(KEY)).toBe('session-abc')
    expect(localStorage.getItem(KEY)).toBeNull()

    saveToken('session-def')
    expect(readSavedToken()).toBe('session-def')
    expect(sessionStorage.getItem(KEY)).toBe('session-def')
  })

  it('US-14-T-3 AC2 clearSavedToken removes token from sessionStorage and respects onlyIf', () => {
    saveToken('newer-session-token')

    // Mismatched token: onlyIf specifies 'stale-token', so newer token should be kept
    clearSavedToken('stale-token')
    expect(readSavedToken()).toBe('newer-session-token')
    expect(sessionStorage.getItem(KEY)).toBe('newer-session-token')

    // Matching token: should clear
    clearSavedToken('newer-session-token')
    expect(readSavedToken()).toBeNull()
    expect(sessionStorage.getItem(KEY)).toBeNull()

    // Unconditional clear
    saveToken('another-token')
    clearSavedToken()
    expect(readSavedToken()).toBeNull()
    expect(sessionStorage.getItem(KEY)).toBeNull()
  })

  it('US-14-T-3 AC3 storage access errors fail gracefully without throwing', () => {
    const blocked = () => { throw new DOMException('blocked', 'SecurityError') }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked)

    expect(readSavedToken()).toBeNull()
    expect(() => saveToken('token-abc')).not.toThrow()
    expect(() => clearSavedToken()).not.toThrow()
  })
})

describe('savedToken (US-1-T-12)', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    sessionStorage.clear()
    localStorage.clear()
  })

  it('US-1-T-12 AC5 saveToken saves and readSavedToken reads it back', () => {
    saveToken('abc')
    expect(readSavedToken()).toBe('abc')
    expect(sessionStorage.getItem(KEY)).toBe('abc')

    saveToken('def')
    expect(readSavedToken()).toBe('def')
  })

  it('US-1-T-12 AC4 clearSavedToken removes it', () => {
    saveToken('abc')

    clearSavedToken()

    expect(readSavedToken()).toBeNull()
    expect(sessionStorage.getItem(KEY)).toBeNull()
  })

  it('US-1-T-12 AC7 clearing an old token leaves a newer one in place', () => {
    saveToken('newer')

    clearSavedToken('old')
    expect(readSavedToken()).toBe('newer')

    clearSavedToken('newer')
    expect(readSavedToken()).toBeNull()
  })

  it('US-1-T-12 AC9 nothing saved or an empty value reads as null', () => {
    expect(readSavedToken()).toBeNull()

    sessionStorage.setItem(KEY, '')

    expect(readSavedToken()).toBeNull()
  })

  it('US-1-T-12 AC9 blocked storage never throws', () => {
    const blocked = () => { throw new DOMException('blocked', 'SecurityError') }
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked)

    expect(readSavedToken()).toBeNull()
    expect(() => saveToken('abc')).not.toThrow()
    expect(() => clearSavedToken()).not.toThrow()
  })
})
