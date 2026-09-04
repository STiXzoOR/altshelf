import { describe, expect, it } from 'vitest'
import { KEY_COLOUR, OG_SIZE, ogCard, truncate } from '@/modules/hub/og-card'

/** The card is a layout tree, so its style is readable without rendering a pixel. */
const styleOf = (title = 'Delta', subtitle = 'Available from 3 sources', tint?: string) => {
  const card = ogCard({ title, subtitle, ...(tint === undefined ? {} : { tint }) })
  if (!('style' in card) || card.style === undefined) {
    throw new Error('the card has no style')
  }
  return card.style
}

describe('the Open Graph card', () => {
  it('renders at the size every scraper crops from', () => {
    expect(OG_SIZE).toEqual({ width: 1200, height: 630 })
    expect(styleOf()).toMatchObject(OG_SIZE)
  })

  it('paints the publisher’s colour when the feed declared one', () => {
    expect(styleOf('Delta', 'x', '#ff0000')).not.toMatchObject({ backgroundColor: styleOf().backgroundColor })
  })

  it('falls back to the key colour when the feed declared none', () => {
    expect(styleOf().backgroundColor).toBe(styleOf('Delta', 'x', KEY_COLOUR).backgroundColor)
  })

  it('falls back rather than throwing on a colour the feed made up', () => {
    expect(styleOf('Delta', 'x', 'chartreuse-ish').backgroundColor).toBe(styleOf().backgroundColor)
  })
})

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
