import { describe, expect, it } from 'vitest'
import { routing } from '../../i18n/routing.ts'

describe('the routing definition', () => {
  it('serves the default locale with no prefix', () => {
    expect(routing.localePrefix).toBe('as-needed')
    expect(routing.defaultLocale).toBe('en-GB')
  })

  it('lists the default locale first and holds no duplicates', () => {
    expect(routing.locales[0]).toBe(routing.defaultLocale)
    expect(new Set(routing.locales).size).toBe(routing.locales.length)
  })

  it('has a message catalogue for every locale it lists', async () => {
    for (const locale of routing.locales) {
      const messages = await import(`../../messages/${locale}.json`)
      expect(Object.keys(messages.default).length).toBeGreaterThan(0)
    }
  })
})
