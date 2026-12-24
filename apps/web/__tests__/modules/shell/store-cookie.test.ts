import { describe, expect, it } from 'vitest'
import { STORE_COOKIE, storeCookie, storeFromCookies, storeNamedIn, storeOf } from '@/modules/shell/store-cookie'

/**
 * The reader's store as a cookie (ADR 0043). One module names the cookie, reads a value out of it and writes one
 * into it, so the hook in the browser and the read on the server cannot disagree about either.
 */

describe('storeOf', () => {
  it('accepts each store', () => {
    expect(storeOf('pal')).toBe('pal')
    expect(storeOf('classic')).toBe('classic')
    expect(storeOf('sidestore')).toBe('sidestore')
    expect(storeOf('feather')).toBe('feather')
    expect(storeOf('livecontainer')).toBe('livecontainer')
    expect(storeOf('all')).toBe('all')
  })

  it('falls back to every store for a value nobody wrote', () => {
    expect(storeOf(undefined)).toBe('all')
    expect(storeOf('')).toBe('all')
    expect(storeOf('nonsense')).toBe('all')
  })
})

describe('storeFromCookies', () => {
  it('reads the store out of a cookie header', () => {
    expect(storeFromCookies(`theme=dark; ${STORE_COOKIE}=classic; other=1`)).toBe('classic')
  })

  it('reads every store when the cookie is absent', () => {
    expect(storeFromCookies('')).toBe('all')
    expect(storeFromCookies('theme=dark')).toBe('all')
  })
})

describe('storeNamedIn', () => {
  it('tells a reader who chose every store from one whose cookie is gone', () => {
    expect(storeNamedIn(`${STORE_COOKIE}=all`)).toBe('all')
    expect(storeNamedIn(`theme=dark; ${STORE_COOKIE}=pal`)).toBe('pal')
    expect(storeNamedIn('theme=dark')).toBeUndefined()
    expect(storeNamedIn(`${STORE_COOKIE}=nonsense`)).toBeUndefined()
  })
})

describe('storeCookie', () => {
  it('writes the store for the whole site, for a year, lax', () => {
    expect(storeCookie('pal')).toBe(`${STORE_COOKIE}=pal; path=/; max-age=31536000; samesite=lax`)
  })

  it('marks the cookie secure when asked', () => {
    expect(storeCookie('pal', { secure: true })).toMatch(/; secure$/)
  })
})
