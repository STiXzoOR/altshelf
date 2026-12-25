import { describe, expect, it } from 'vitest'
import { LANGUAGES, routing } from '../../i18n/routing.ts'

describe('the routing definition', () => {
  it('serves the default locale with no prefix', () => {
    expect(routing.localePrefix).toBe('as-needed')
    expect(routing.defaultLocale).toBe('en-GB')
  })

  it('lists the default locale first and holds no duplicates', () => {
    expect(routing.locales[0]).toBe(routing.defaultLocale)
    expect(new Set(routing.locales).size).toBe(routing.locales.length)
  })

  it('speaks six languages, each named in itself and in its own letters', () => {
    expect(LANGUAGES.map((language) => [language.locale, language.name])).toEqual([
      ['en-GB', 'English (UK)'],
      ['de', 'Deutsch'],
      ['el', 'Ελληνικά'],
      ['es', 'Español'],
      ['fr', 'Français'],
      ['pt-BR', 'Português (Brasil)']
    ])
    expect(routing.locales).toEqual(LANGUAGES.map((language) => language.locale))
  })

  it('holds the language a reader chose for a year, and not until the browser is closed', () => {
    expect(routing.localeCookie).toMatchObject({ maxAge: 31_536_000 })
  })

  it('has a message catalogue for every locale it lists', async () => {
    for (const locale of routing.locales) {
      const messages = await import(`../../messages/${locale}.json`)
      expect(Object.keys(messages.default).length).toBeGreaterThan(0)
    }
  })
})
