import { describe, expect, it } from 'vitest'
import { plain, truncate } from '@/modules/hub/og-words'

describe('a title too long for the card', () => {
  it('is left alone at sixty characters', () => {
    const sixty = 'a'.repeat(60)

    expect(truncate(sixty)).toBe(sixty)
  })

  it('is cut on a word rather than mid-syllable', () => {
    const title = 'A Very Long Application Name That Nobody Would Ever Actually Publish'

    // The last whole word that fits, not the last sixty characters: cutting "Actually" in half would read as a
    // rendering fault rather than as a title that is long.
    expect(truncate(title)).toBe('A Very Long Application Name That Nobody Would Ever…')
    expect(truncate(title).length).toBeLessThanOrEqual(61)
  })

  it('cuts a single unbroken word at the limit rather than showing nothing', () => {
    expect(truncate('b'.repeat(80))).toBe(`${'b'.repeat(60)}…`)
  })
})

describe('words the font cannot draw', () => {
  const without = (text: string, ...missing: string[]) => plain(text, new Set(missing))

  it('are left as they are when it can draw every letter', () => {
    expect(without('Größe – “Delta”')).toBe('Größe – “Delta”')
  })

  it('keep the letter under a mark the font lacks, so a Vietnamese name still reads', () => {
    expect(without('TiệmPhởCủaAnhHai', 'ệ', 'ở', 'ủ')).toBe('TiemPhoCuaAnhHai')
    expect(without('bản đen', 'ả', 'đ')).toBe('ban den')
  })

  it('become the plain letter behind a decorative one', () => {
    expect(without('𝐙one：A', '𝐙', '：')).toBe('Zone:A')
  })

  it('leave no box, and nothing hanging where they were', () => {
    expect(without('Acrobat+🗿', '🗿')).toBe('Acrobat')
    expect(without('Kalak | كَلَك', 'كَ', 'لَ', 'ك')).toBe('Kalak')
    expect(without('🍻 » Bitte ein Git! Repo 🗿', '🍻', '🗿')).toBe('Bitte ein Git! Repo')
  })

  it('are nothing at all when no letter is left', () => {
    expect(without('轻松', '轻', '松')).toBe('')
    expect(without('ジャン!!', 'ジ', 'ャ', 'ン')).toBe('')
  })

  it('stay on one line, whatever the feed put between them', () => {
    expect(without('Classic games,\n one  app')).toBe('Classic games, one app')
  })
})
