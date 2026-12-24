import { describe, expect, it } from 'vitest'
import { CATEGORIES } from '@altshelf/core/categories'
import { decideCategory, GENRE_TO_CATEGORY } from '../../src/write/decide-category.ts'

const none = { declared: 'other', othersDeclared: [] } as const

describe('decideCategory', () => {
  it('lets a reviewed override win over everything', () => {
    expect(decideCategory({ ...none, override: 'utilities', declared: 'games', name: 'Delta' })).toEqual({
      category: 'utilities',
      from: 'override'
    })
  })

  it('keeps what the feed declared', () => {
    expect(decideCategory({ ...none, declared: 'games', appStoreGenre: 'Entertainment', name: 'Delta' })).toEqual({
      category: 'games',
      from: 'feed'
    })
  })

  it('borrows the most common category another source declared, ties in CATEGORIES order', () => {
    expect(decideCategory({ ...none, othersDeclared: ['other', 'utilities'], name: 'x' })).toEqual({
      category: 'utilities',
      from: 'other-source'
    })
    expect(decideCategory({ ...none, othersDeclared: ['utilities', 'games'], name: 'x' }).category).toBe('games')
    expect(decideCategory({ ...none, othersDeclared: ['utilities', 'games', 'utilities'], name: 'x' }).category).toBe(
      'utilities'
    )
  })

  it('maps YouTube’s App Store genre', () => {
    expect(decideCategory({ ...none, appStoreGenre: 'Photo & Video', name: 'YouTube' })).toEqual({
      category: 'photo-video',
      from: 'app-store'
    })
  })

  it('maps Spotify’s App Store genre', () => {
    expect(decideCategory({ ...none, appStoreGenre: 'Music', name: 'Spotify' })).toEqual({
      category: 'entertainment',
      from: 'app-store'
    })
  })

  // The lookup's word for the genre the App Store calls Books, seen on 2026-12-23.
  it('maps the genre of a book reader', () => {
    expect(decideCategory({ ...none, appStoreGenre: 'Book', name: 'Kindle' }).category).toBe('entertainment')
  })

  it('falls through to the keywords for a genre nobody mapped', () => {
    expect(decideCategory({ ...none, appStoreGenre: 'Stickers', name: 'Telegram' })).toEqual({
      category: 'social',
      from: 'keywords'
    })
  })

  it('reads the name and subtitle when nobody else knows', () => {
    expect(decideCategory({ ...none, name: 'PPSSPP', subtitle: 'PSP emulator' })).toEqual({
      category: 'games',
      from: 'keywords'
    })
  })

  it.each([
    ['iSH Shell', 'developer'],
    ['Aidoku', 'other'],
    ['Anime Now', 'entertainment'],
    ['Discord', 'social'],
    ['Halide Camera', 'photo-video'],
    ['ProtonVPN', 'other'],
    ['Proton VPN', 'utilities']
  ])('reads %s as %s', (name, category) => {
    expect(decideCategory({ ...none, name }).category).toBe(category)
  })

  it('says other, honestly, when nothing matches', () => {
    expect(decideCategory({ ...none, name: 'Foo' })).toEqual({ category: 'other', from: 'none' })
  })

  it('maps every App Store genre to a documented category that is not other', () => {
    for (const category of Object.values(GENRE_TO_CATEGORY)) {
      expect(CATEGORIES).toContain(category)
      expect(category).not.toBe('other')
    }
  })

  it.each(['__proto__', 'constructor', 'toString'])('takes the genre %s for one it does not know', (appStoreGenre) => {
    expect(decideCategory({ ...none, name: 'Plain', appStoreGenre })).toEqual({ category: 'other', from: 'none' })
  })
})
