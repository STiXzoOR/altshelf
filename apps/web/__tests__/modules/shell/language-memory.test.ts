import { afterEach, describe, expect, it, vi } from 'vitest'
import { chosenLanguage, recordLanguage, settleLanguage, wasLedHere } from '@/modules/shell/language-memory'

const RECORD = 'altshelf-language'
const YEAR = 'path=/; max-age=31536000; samesite=lax'
const written = () => vi.spyOn(document, 'cookie', 'set')

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  document.cookie = 'NEXT_LOCALE=; path=/; max-age=0'
  window.history.replaceState(null, '', '/')
})

describe('the language a reader chose, at the start of a visit', () => {
  it('is written again for its full year, and recorded, because Safari ends a script’s cookie after a week', () => {
    document.cookie = 'NEXT_LOCALE=pt-BR; path=/'
    const writes = written()

    expect(settleLanguage()).toBeUndefined()

    expect(writes.mock.calls).toEqual([[`NEXT_LOCALE=pt-BR; ${YEAR}`]])
    expect(localStorage.getItem(RECORD)).toBe('pt-BR')
  })

  it('comes back from the record once the cookie has ended, and is said, because the page came without it', () => {
    localStorage.setItem(RECORD, 'en-GB')

    expect(settleLanguage()).toBe('en-GB')
    expect(document.cookie).toContain('NEXT_LOCALE=en-GB')
    expect(settleLanguage()).toBeUndefined()
  })

  it('is the cookie’s where the two disagree, because the site has read that one', () => {
    localStorage.setItem(RECORD, 'en-GB')
    document.cookie = 'NEXT_LOCALE=de; path=/'

    expect(settleLanguage()).toBeUndefined()
    expect(chosenLanguage()).toBe('de')
    expect(localStorage.getItem(RECORD)).toBe('de')
  })

  it('is given up where cookies are refused, or every visit would ask for another page', () => {
    localStorage.setItem(RECORD, 'de')
    written().mockImplementation(() => {})

    expect(settleLanguage()).toBeUndefined()
    expect(localStorage.getItem(RECORD)).toBeNull()
  })

  it.each(['', 'other=1', 'NEXT_LOCALE=xx'])('is none for a reader who chose none: "%s"', (cookie) => {
    localStorage.setItem(RECORD, 'xx')
    document.cookie = `${cookie}; path=/`
    const writes = written()

    expect(settleLanguage()).toBeUndefined()
    expect(chosenLanguage()).toBeUndefined()
    expect(writes).not.toHaveBeenCalled()
  })
})

it('is recorded when it is chosen, for a reader who leaves at once', () => {
  document.cookie = 'NEXT_LOCALE=el; path=/'
  recordLanguage()

  expect(localStorage.getItem(RECORD)).toBe('el')
})

describe('a page', () => {
  const redirects = (redirectCount: number, older = redirectCount) => {
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ redirectCount } as PerformanceNavigationTiming])
    vi.stubGlobal('performance', Object.assign(Object.create(performance), { navigation: { redirectCount: older } }))
  }
  afterEach(() => vi.unstubAllGlobals())

  it('is where the site led the reader, at an address without a language or after a redirect', () => {
    redirects(0)
    expect(wasLedHere()).toBe(true)

    window.history.replaceState(null, '', '/de/apps')
    redirects(1)
    expect(wasLedHere()).toBe(true)
  })

  it('is where the site led a reader in Safari, whose newer count of redirects is always none', () => {
    window.history.replaceState(null, '', '/de/apps')
    redirects(0, 1)

    expect(wasLedHere()).toBe(true)
  })

  it('is what they asked for, where the address they opened says the language: a link somebody sent', () => {
    window.history.replaceState(null, '', '/de/apps')
    redirects(0)

    expect(wasLedHere()).toBe(false)
  })
})
