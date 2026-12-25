import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readersLanguage, TellLanguage } from '@/modules/shell/reader-language'
import { render } from '../../helpers/render'

describe('the language the site answers a reader in', () => {
  it.each([
    ['the first of the browser’s that we have', '', ['fr-CA', 'de-AT', 'en'], 'de'],
    ['English where that comes first', '', ['en-US', 'de'], 'en-GB'],
    ['the default one where we have none of them', '', ['den', 'ja'], 'en-GB'],
    ['the one they chose, whatever the browser says', 'a=b; NEXT_LOCALE=de', ['en-US'], 'de'],
    ['English where they chose that in a German browser', 'NEXT_LOCALE=en-GB', ['de'], 'en-GB'],
    ['the browser’s where the choice is none of ours', 'NEXT_LOCALE=xx', ['de'], 'de']
  ])('is %s', (_, cookies, languages, language) => {
    expect(readersLanguage(cookies, languages)).toBe(language)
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
    Reflect.deleteProperty(navigator, 'serviceWorker')
    document.cookie = 'NEXT_LOCALE=; path=/; max-age=0'
  })

  it('is told of it by every page, whichever language that is in', async () => {
    document.cookie = 'NEXT_LOCALE=de; path=/'
    render(<TellLanguage />)
    await act(async () => {})

    expect(controller.postMessage).toHaveBeenCalledExactlyOnceWith({ type: 'LANGUAGE', language: 'de' })
  })
})
