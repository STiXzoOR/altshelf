import { describe, expect, it } from 'vitest'
import { CATEGORIES, normalizeCategory } from '../src/categories.ts'

describe('normalizeCategory', () => {
  it('keeps every documented category', () => {
    for (const category of CATEGORIES) {
      expect(normalizeCategory(category)).toBe(category)
    }
  })

  it.each([
    ['Games', 'games'],
    ['ENTERTAINMENT', 'entertainment'],
    ['  Social  ', 'social'],
    ['Photo & Video', 'photo-video'],
    ['photo_video', 'photo-video']
  ])('normalizes %s to %s', (input, expected) => {
    expect(normalizeCategory(input)).toBe(expected)
  })

  // Observed once in the corpus. A typo that silently becomes "other" loses a real categorisation.
  it('corrects the misspelling the corpus actually contains', () => {
    expect(normalizeCategory('utilites')).toBe('utilities')
  })

  // dylib, news, music and education all appear in the corpus but are not in AltStore's documented set.
  it.each([['dylib'], ['news'], ['music'], ['education'], ['24.04.1'], ['nonsense']])(
    'falls back to other for the undocumented %s',
    (input) => {
      expect(normalizeCategory(input)).toBe('other')
    }
  )

  it.each([[null], [undefined], [42], [{}], ['']])('falls back to other for %s', (input) => {
    expect(normalizeCategory(input)).toBe('other')
  })
})
