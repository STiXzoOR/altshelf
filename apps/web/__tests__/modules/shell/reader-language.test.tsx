import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readersLanguage, TellLanguage } from '@/modules/shell/reader-language'
import { render } from '../../helpers/render'

describe('the language the site answers a reader in', () => {
  afterEach(() => localStorage.clear())

  it.each([
    ['the first of the browser’s that we have', '', ['it-IT', 'de-AT', 'en'], 'de'],
    ['English where that comes first', '', ['en-US', 'de'], 'en-GB'],
    ['the default one where we have none of them', '', ['den', 'ja'], 'en-GB'],
    ['the one they chose, whatever the browser says', 'de', ['en-US'], 'de'],
    ['English where they chose that in a German browser', 'en-GB', ['de'], 'en-GB'],
    ['the browser’s where the choice is gone from the site', 'xx', ['de'], 'de']
  ])('is %s', (_, chosen, languages, language) => {
    localStorage.setItem('altshelf-language', chosen)
    expect(readersLanguage(languages)).toBe(language)
  })
})

describe('the worker', () => {
  const controller = { postMessage: vi.fn() }
  beforeEach(() => {
    Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { controller } })
  })
  afterEach(() => {
    vi.restoreAllMocks()
    controller.postMessage.mockClear()
    localStorage.clear()
    Reflect.deleteProperty(navigator, 'serviceWorker')
    document.cookie = 'NEXT_LOCALE=; path=/; max-age=0'
  })

  it('is told of it by every page, whichever language that is in', async () => {
    document.cookie = 'NEXT_LOCALE=de; path=/'
    render(<TellLanguage />)
    await act(async () => {})

    expect(controller.postMessage).toHaveBeenCalledExactlyOnceWith({ type: 'LANGUAGE', language: 'de' })
    // Recorded with it: another language on screen is what a choice looks like.
    expect(localStorage.getItem('altshelf-language')).toBe('de')
  })

  it('is told of the one they chose, once its cookie has ended', async () => {
    localStorage.setItem('altshelf-language', 'el')
    render(<TellLanguage />)
    await act(async () => {})

    expect(controller.postMessage).toHaveBeenCalledExactlyOnceWith({ type: 'LANGUAGE', language: 'el' })
  })
})
