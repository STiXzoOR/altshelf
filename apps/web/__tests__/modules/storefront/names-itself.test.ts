import { describe, expect, it } from 'vitest'
import { routing } from '@/i18n/routing'
import { namesItself } from '@/modules/storefront/names-itself'

const catalogues = import.meta.glob<{ get: { sourceWords: string } }>('../../../messages/*.json', {
  eager: true,
  import: 'default'
})
const wordsIn = (locale: string): string => catalogues[`../../../messages/${locale}.json`]?.get.sourceWords ?? ''

describe('a source whose name says that it is one', () => {
  it.each([
    ['en-GB', 'Quantum Source'],
    ['en-GB', 'altsource'],
    ['en-GB', 'Ny’s REPO'],
    ['de', 'Die Quelle'],
    // Most sources have an English name, whoever reads it.
    ['de', 'Quantum Source']
  ])('is known in %s: %s', (locale, name) => {
    expect(namesItself(name, wordsIn(locale))).toBe(true)
  })

  it.each(['Πηγή του Νίκου', 'ΠΗΓΗ', 'πηγη εφαρμογών'])(
    'is known with its accent, without it and in capitals: %s',
    (name) => {
      expect(namesItself(name, 'source, repo, πηγή')).toBe(true)
    }
  )

  it('is known by an accent of its own that the reader’s word has not', () => {
    expect(namesItself('Depot de Luc', 'source, dépôt')).toBe(true)
  })

  it('is no other', () => {
    for (const locale of routing.locales) {
      expect(namesItself('AltStore', wordsIn(locale))).toBe(false)
    }
  })

  it('has the English words in every language, and never none', () => {
    for (const locale of routing.locales) {
      expect(namesItself('Quantum Source', wordsIn(locale)), locale).toBe(true)
      expect(
        wordsIn(locale)
          .split(',')
          .every((word) => word.trim() !== ''),
        locale
      ).toBe(true)
    }
  })
})
