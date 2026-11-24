import { afterEach, describe, expect, it, vi } from 'vitest'

import { clearSavedToken, readSavedToken, saveToken } from '@/lib/savedToken'

const KEY = 'fridgewatch.accessToken'

describe('savedToken (US-1-T-12)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('US-1-T-12 AC5 saveToken saves and readSavedToken reads it back', () => {
    saveToken('abc')
    expect(readSavedToken()).toBe('abc')
    expect(localStorage.getItem(KEY)).toBe('abc')

    saveToken('def')
    expect(readSavedToken()).toBe('def')
  })

  it('US-1-T-12 AC4 clearSavedToken removes it', () => {
    saveToken('abc')

    clearSavedToken()

    expect(readSavedToken()).toBeNull()
    expect(localStorage.getItem(KEY)).toBeNull()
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

    localStorage.setItem(KEY, '')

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
