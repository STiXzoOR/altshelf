import type { Node } from '@takumi-rs/helpers'
import { describe, expect, it } from 'vitest'
import { brandIconSvg } from '@altshelf/ui/brand/icon'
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

/** Every node of the card, in the order it is drawn. */
const nodesOf = (node: Node): Node[] => [
  node,
  ...(node.type === 'container' ? (node.children ?? []).flatMap((child) => nodesOf(child)) : [])
]

describe('the lockup', () => {
  const card = ogCard({ title: 'Delta', subtitle: 'Available from 3 sources' })
  const nodes = nodesOf(card)

  it('puts the cabinet before the title', () => {
    const icon = nodes.findIndex((node) => node.type === 'image')
    const title = nodes.findIndex((node) => node.type === 'text' && node.text === 'Delta')
    const svg = brandIconSvg({ appearance: 'default', shape: 'squircle', samples: 64 })

    expect(nodes[icon]).toMatchObject({
      src: `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`,
      width: 120,
      height: 120
    })
    expect(icon).toBeLessThan(title)
  })

  it('gives the title, the subtitle and the site a line each', () => {
    const words = nodes.find(
      (node) => node.type === 'container' && node.children?.every((child) => child.type === 'text')
    )

    // Without `display` Takumi lays the three out as one run of words, whatever the direction says.
    expect(words).toMatchObject({
      style: { display: 'flex', flexDirection: 'column' },
      children: [{ text: 'Delta' }, { text: 'Available from 3 sources' }, { text: 'altshelf.app' }]
    })
    expect(card).toMatchObject({ style: { display: 'flex', flexDirection: 'row' } })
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
