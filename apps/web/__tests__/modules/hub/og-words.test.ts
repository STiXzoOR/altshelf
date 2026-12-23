import { describe, expect, it } from 'vitest'
import { plain, truncate, visible } from '@/modules/hub/og-words'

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

  it('counts what a reader counts, and cuts no emoji in half', () => {
    const family = '\u{1F468}\u200D\u{1F469}\u200D\u{1F467}'

    expect(truncate(family.repeat(60))).toBe(family.repeat(60))
    expect(truncate(`${'a'.repeat(59)}${family}b`)).toBe(`${'a'.repeat(59)}${family}…`)
  })
})

describe('a publisher’s words', () => {
  it.each([
    ['turned around by an override', 'Safe app \u202Egnp.exe', 'Safe app gnp.exe'],
    ['turned around by an isolate', '\u2066Safe\u2069 app', 'Safe app'],
    ['turned around by a mark', '\u200FSafe\u061C app', 'Safe app'],
    ['with a space of no width', 'De\u200Blta\uFEFF', 'Delta'],
    ['with a hyphen that is not there', 'De\u00ADlta', 'Delta'],
    ['with a letter that draws nothing', 'Delta\u3164\u2800', 'Delta'],
    ['with a control character', 'De\u0007lta\u0000', 'Delta'],
    ['with half a character', 'Delta\uD83D', 'Delta'],
    ['on two lines', 'Delta\n\tEmulator', 'Delta Emulator']
  ])('say what they show: %s', (_name, text, shown) => {
    expect(visible(text)).toBe(shown)
    expect(plain(text, new Set())).toBe(shown)
  })

  it('keep the joints and the colour of an emoji, which are not there to deceive', () => {
    const emoji = '\u2764\uFE0F \u{1F468}\u{1F3FD}\u200D\u{1F4BB}'

    expect(visible(emoji)).toBe(emoji)
  })

  it('are cut before they are laid out, because a feed may send a book', () => {
    expect(plain('word '.repeat(50_000), new Set()).length).toBeLessThanOrEqual(301)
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

  it('are nothing at all when most letters are gone, because what is left is another name', () => {
    const kana = [...'で彼女を召喚したらジャン負け脱ぎお花見']

    expect(without('ARで彼女を召喚したら…X', ...kana)).toBe('')
    expect(without('負け脱ぎジャン!! お花見Ver.', ...kana)).toBe('')
    expect(without('中文版 Delta', '中', '文', '版')).toBe('Delta')
  })

  it('are nothing at all when no letter is left', () => {
    expect(without('轻松', '轻', '松')).toBe('')
    expect(without('ジャン!!', 'ジ', 'ャ', 'ン')).toBe('')
  })

  it('stay on one line, whatever the feed put between them', () => {
    expect(without('Classic games,\n one  app')).toBe('Classic games, one app')
  })
})
