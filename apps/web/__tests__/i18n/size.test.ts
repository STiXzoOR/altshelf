import { createFormatter } from 'next-intl'
import { describe, expect, it } from 'vitest'
import { FORMATS } from '@/i18n/formats'
import { routing } from '@/i18n/routing'
import { formatSize, splitSize } from '@/i18n/size'

const inLanguage = (locale: string) => createFormatter({ locale, formats: FORMATS, timeZone: 'UTC' })
/** `Intl` parts a figure from its unit with one of several spaces, and which one is its own affair. */
const plain = (text: string): string => text.replaceAll(/\s/gu, ' ')

describe('a download size', () => {
  it.each([
    ['en-GB', '41 kB', '160 MB', '1.1 GB'],
    ['de', '41 kB', '160 MB', '1,1 GB'],
    ['el', '41 kB', '160 MB', '1,1 GB'],
    ['es', '41 kB', '160 MB', '1,1 GB'],
    ['fr', '41 ko', '160 Mo', '1,1 Go'],
    ['pt-BR', '41 kB', '160 MB', '1,1 GB']
  ])('is written as %s writes it', (locale, small, medium, large) => {
    const format = inLanguage(locale)

    expect([41_000, 160_000_000, 1_076_000_000].map((bytes) => plain(formatSize(format, bytes)))).toEqual([
      small,
      medium,
      large
    ])
  })

  it.each(routing.locales)('comes apart into its figure and its unit in %s, whatever is between them', (locale) => {
    const parts = splitSize(formatSize(inLanguage(locale), 160_000_000))

    expect(parts).toEqual({ figure: '160', unit: locale === 'fr' ? 'Mo' : 'MB' })
  })

  it('keeps a figure whole that has a space in it, as French writes a thousand', () => {
    const parts = splitSize(formatSize(inLanguage('fr'), 1_234_500_000_000))

    expect({ figure: plain(parts.figure), unit: parts.unit }).toEqual({ figure: '1 234,5', unit: 'Go' })
  })
})

describe('a row of names', () => {
  it.each([
    ['en-GB', 'A, B, C'],
    ['de', 'A, B und C'],
    ['el', 'A, B, C'],
    ['fr', 'A, B et C'],
    ['pt-BR', 'A, B e C']
  ])('is written as %s writes it', (locale, row) => {
    expect(inLanguage(locale).list(['A', 'B', 'C'], 'row')).toBe(row)
  })
})
