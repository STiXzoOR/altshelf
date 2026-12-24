// @vitest-environment node
import { type MeasuredNode, Renderer } from '@takumi-rs/core'
import type { Node } from '@takumi-rs/helpers'
import { describe, expect, it } from 'vitest'
import { contrast, fitToSrgb, toOklchParts } from '@altshelf/core/colors'
import { brandIconSvg } from '@altshelf/ui/brand/icon'
import { BRAND_PALETTE } from '@altshelf/ui/brand/palette'
import { WORDMARK } from '@altshelf/ui/brand/wordmark-path'
import { tintPair } from '@/lib/tint'
import { type OgCard, ogCard, type OgIcon } from '@/modules/hub/og-card'

const PICTURE = new Uint8Array([1, 2, 3])
const icon = (name: string): OgIcon => ({ name, picture: PICTURE })

const APP: OgCard = {
  shape: 'app',
  icon: icon('Delta'),
  name: 'Delta',
  nameless: 'An app on AltShelf',
  subtitle: 'Classic games, one app',
  source: 'STiX Apps',
  category: 'Games'
}
const SOURCE: OgCard = {
  shape: 'source',
  icon: icon('STiX Apps'),
  name: 'STiX Apps',
  nameless: 'A source on AltShelf',
  trust: 'Developer · 12 apps',
  icons: ['Delta', 'Clip', 'Dolphin'].map(icon)
}
const LIST: OgCard = {
  shape: 'list',
  title: 'Games',
  count: '485 apps',
  icons: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].map(icon)
}
const PAGE: OgCard = { shape: 'page', title: 'About AltShelf', line: 'A directory of third-party sources.' }
const SHAPES = { app: APP, source: SOURCE, list: LIST, page: PAGE }

/** Every node of the card, in the order it is drawn. */
const nodesOf = (node: Node): Node[] => [
  node,
  ...(node.type === 'container' ? (node.children ?? []).flatMap((child) => nodesOf(child)) : [])
]
const wordsOf = (card: OgCard, missing?: ReadonlySet<string>): string[] =>
  nodesOf(ogCard(card, missing)).flatMap((node) => (node.type === 'text' ? [node.text] : []))
const picturesOf = (card: OgCard): Node[] =>
  nodesOf(ogCard(card)).filter((node) => node.type === 'image' && node.src === PICTURE)

/** The site's name under every card: its outlines, in white, as the renderer is handed them. */
const isWordmark = (node: Node): boolean => {
  if (node.type !== 'image' || typeof node.src !== 'string') {
    return false
  }
  const svg = Buffer.from(node.src.split(',')[1] ?? '', 'base64').toString()
  return svg.includes(`d="${WORDMARK.d}"`) && svg.includes('fill="#ffffff"')
}

const groundOf = (card: OgCard): string => String(ogCard(card).style?.backgroundImage)
const coloursOf = (ground: string): string[] => ground.match(/oklch\([^)]*\)/g) ?? []

describe('every share card', () => {
  it.each(Object.entries(SHAPES))('%s is the size every scraper crops from', (_shape, card) => {
    expect(ogCard(card).style).toMatchObject({ width: 1200, height: 630 })
  })

  it.each(Object.entries(SHAPES))('%s carries the cabinet and the name of the site', (_shape, card) => {
    const svg = brandIconSvg({ appearance: 'default', shape: 'squircle', variant: 'full', samples: 64 })
    const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`

    expect(nodesOf(ogCard(card)).filter((node) => node.type === 'image' && node.src === src)).toHaveLength(1)
    expect(nodesOf(ogCard(card)).filter(isWordmark)).toHaveLength(1)
    expect(wordsOf(card)).not.toContain('AltShelf')
  })

  it.each(Object.entries(SHAPES))('%s sets nothing under 28 pixels, all of it white', (_shape, card) => {
    for (const node of nodesOf(ogCard(card))) {
      if (node.type === 'text') {
        expect(Number(node.style?.fontSize), node.text).toBeGreaterThanOrEqual(28)
        expect(node.style?.color, node.text).toBe('#ffffff')
      }
    }
  })

  it('hands the renderer no address, because it would fetch it', () => {
    for (const card of Object.values(SHAPES)) {
      for (const node of nodesOf(ogCard(card))) {
        expect(node.type === 'image' && typeof node.src === 'string' ? node.src : 'data:').toMatch(/^data:/)
      }
    }
  })
})

describe('the ground', () => {
  it('is the brand’s ink where no publisher chose a colour', () => {
    const ink = BRAND_PALETTE.default

    for (const card of Object.values(SHAPES)) {
      expect(coloursOf(groundOf(card))).toEqual([ink.groundTop.oklch, ink.groundBottom.oklch])
    }
  })

  it('is the publisher’s colour where one did', () => {
    const tint = 'oklch(0.45 0.12 290)'

    expect(coloursOf(groundOf({ ...APP, tint }))[0]).toBe(tintPair(tint)?.tint)
  })

  it.each(['oklch(0.5498 0.2718 297.43)', 'oklch(0.8479 0.1736 86.06)'])(
    'keeps the hue of %s from its head to its foot',
    (tint) => {
      for (const colour of coloursOf(groundOf({ ...APP, tint }))) {
        expect(fitToSrgb(colour), colour).toBe(colour)
        expect(toOklchParts(colour)?.h).toBe(toOklchParts(tint)?.h)
      }
    }
  )

  it('is the ink for a colour the feed made up', () => {
    expect(groundOf({ ...APP, tint: 'chartreuse-ish' })).toBe(groundOf(APP))
  })

  it.each([undefined, 'oklch(0.95 0.2 110)', 'oklch(1 0 0)', 'oklch(0.7 0.25 30)', 'oklch(0.2 0.02 200)'])(
    'carries white words at AA over all of it: %s',
    (tint) => {
      const colours = coloursOf(groundOf(tint === undefined ? APP : { ...APP, tint }))

      expect(colours).toHaveLength(2)
      for (const colour of colours) {
        expect(contrast(colour, 'oklch(1 0 0)'), colour).toBeGreaterThanOrEqual(4.5)
      }
    }
  )
})

describe('what each shape says and shows', () => {
  it('an app: its icon, its name, its line, and where it comes from', () => {
    expect(wordsOf(APP)).toEqual(['Delta', 'Classic games, one app', 'Games · STiX Apps'])
    expect(picturesOf(APP)).toHaveLength(1)
  })

  it('an app its feed says nothing more about', () => {
    expect(wordsOf({ shape: 'app', icon: icon('Delta'), name: 'Delta', nameless: 'An app on AltShelf' })).toEqual([
      'Delta'
    ])
  })

  it('a source: its icon, its name, its trust and up to five of its apps', () => {
    expect(wordsOf(SOURCE)).toEqual(['STiX Apps', 'Developer · 12 apps'])
    expect(picturesOf(SOURCE)).toHaveLength(4)
    expect(picturesOf({ ...SOURCE, icons: [...'abcdefgh'].map(icon) })).toHaveLength(6)
  })

  it('a list: its title, how many are in it and up to eight of them', () => {
    expect(wordsOf(LIST)).toEqual(['Games', '485 apps'])
    expect(picturesOf({ ...LIST, icons: [...'abcdefghijkl'].map(icon) })).toHaveLength(8)
  })

  it('a page: its title and one line, and no picture', () => {
    expect(wordsOf(PAGE)).toEqual(['About AltShelf', 'A directory of third-party sources.'])
    expect(picturesOf(PAGE)).toHaveLength(0)
  })

  it('a ground behind a picture, because some are half transparent', () => {
    expect(picturesOf(APP)[0]?.style?.backgroundColor).toBe('rgb(255 255 255 / 0.16)')
  })

  it('the initial on a tile, for an icon that did not come', () => {
    expect(wordsOf({ ...APP, icon: { name: 'delta' } })).toContain('D')
    expect(picturesOf({ ...APP, icon: { name: 'delta' } })).toHaveLength(0)
  })

  it('no box for a letter no font here has', () => {
    expect(wordsOf({ ...APP, name: 'Acrobat+🗿' }, new Set(['🗿']))[0]).toBe('Acrobat')
  })

  it('the site’s own words for a name nobody could read, and never another line in its place', () => {
    const missing = new Set(['轻', '松'])

    expect(wordsOf({ ...APP, name: '轻松' }, missing)).toEqual([
      'An app on AltShelf',
      'Classic games, one app',
      'Games · STiX Apps'
    ])
    expect(picturesOf({ ...APP, name: '轻松' })).toHaveLength(1)
    expect(wordsOf({ ...SOURCE, name: '轻松' }, missing)[0]).toBe('A source on AltShelf')
    expect(wordsOf({ ...LIST, title: '轻松', nameless: 'A source on AltShelf' }, missing)[0]).toBe(
      'A source on AltShelf'
    )
    expect(wordsOf({ ...PAGE, title: '轻松', nameless: 'An app on AltShelf' }, missing)[0]).toBe('An app on AltShelf')
  })

  it('the same for a name made of nothing but what nobody sees', () => {
    expect(wordsOf({ ...APP, name: '\u200B\u3164' })[0]).toBe('An app on AltShelf')
  })

  it('another sentence where the one with the name in it would have a hole', () => {
    const line = {
      name: '轻松',
      words: 'What 轻松 has announced, newest first.',
      nameless: 'What this source has announced, newest first.'
    }

    expect(wordsOf({ ...PAGE, line })[1]).toBe(line.words)
    expect(wordsOf({ ...PAGE, line }, new Set(['轻', '松']))[1]).toBe(line.nameless)
  })

  it('no tile with nothing on it, beside the words or on the shelf', () => {
    const missing = new Set(['轻', '松'])
    const tilesOf = (card: OgCard) =>
      nodesOf(ogCard(card, missing)).filter(
        (node) => node.type === 'container' && node.style?.backgroundColor === 'rgb(255 255 255 / 0.16)'
      )

    expect(tilesOf({ ...APP, name: '轻松', icon: { name: '轻松' } })).toHaveLength(0)
    expect(tilesOf({ ...APP, icon: { name: 'Delta' } })).toHaveLength(1)
    expect(tilesOf({ ...SOURCE, icons: [{ name: '轻松' }, { name: 'Delta' }] })).toHaveLength(1)
  })
})

/** Where a line of words was put on the card. */
interface Line {
  text: string
  top: number
  bottom: number
  right: number
}

/** The share of a run's height at each end that the font leaves empty: the box is 1.3 em, and a title's line 1.08. */
const EMPTY = 0.1

/** Where the card's own children end and begin: what it is about, and the lockup under it. */
function bottomOf(node: MeasuredNode): number {
  return Math.max(node.transform[5] + (node.children.length === 0 ? node.height : 0), ...node.children.map(bottomOf))
}

/** The renderer's own layout. A run is placed in its node, and a node's transform is where it is on the card. */
function linesOf(node: MeasuredNode): Line[] {
  const [, , , , left, top] = node.transform

  return [
    ...node.runs.map((run) => ({
      text: run.text,
      top: top + run.y + run.height * EMPTY,
      bottom: top + run.y + run.height * (1 - EMPTY),
      right: left + run.x + run.width
    })),
    ...node.children.flatMap((child) => linesOf(child))
  ]
}

/** The site's name is a picture, so it has no run of its own: its row is its whole box. */
function pictured(node: MeasuredNode): Line {
  const [, , , , left, top] = node.transform
  return { text: 'AltShelf', top, bottom: top + node.height, right: left + node.width }
}

const LONG = 'Null’s Clash - clash of clans - private server (Hacked)'
const LONG_LINE =
  'Verwaltet Benutzerkontoeinstellungen, Datenschutzeinstellungen und Benachrichtigungseinstellungen für sämtliche Anwendungen auf dem Gerät, ganz ohne Computer und ohne Anmeldung.'

describe('the layout, as the renderer measures it', () => {
  const renderer = new Renderer({})

  it.each<[string, OgCard]>([
    ['an app', APP],
    ['an app with a long name and a long German line', { ...APP, name: LONG, subtitle: LONG_LINE, source: LONG }],
    ['an app whose name is one long word', { ...APP, name: 'Benachrichtigungseinstellungen' }],
    ['a source', SOURCE],
    ['a source with a long name', { ...SOURCE, name: LONG, trust: LONG }],
    ['a list', LIST],
    ['a list with a long title', { ...LIST, title: LONG }],
    ['a page', PAGE],
    ['a page with a long title and a long line', { ...PAGE, title: LONG, line: LONG_LINE }]
  ])('%s: nothing shares its room, and nothing leaves the card', async (_name, card) => {
    // The bytes are not a picture, but an image's size is given, so the layout is the same without them.
    const measured = await renderer.measure(ogCard(card), { width: 1200, height: 630 })
    const [body, lockup] = measured.children
    const name = lockup?.children.at(-1)
    const lines = [...linesOf(measured), ...(name === undefined ? [] : [pictured(name)])]

    expect((lockup?.transform[5] ?? 0) - (body === undefined ? 0 : bottomOf(body))).toBeGreaterThanOrEqual(28)
    const rows = [...new Map(lines.map((line) => [Math.round(line.top), line])).values()].toSorted(
      (one, other) => one.top - other.top
    )

    expect(rows.length).toBeGreaterThanOrEqual(3)
    for (const [index, row] of rows.entries()) {
      expect(row.top, row.text).toBeGreaterThanOrEqual(48)
      expect(row.bottom, row.text).toBeLessThanOrEqual(630 - 48)
      const next = rows[index + 1]
      if (next !== undefined) {
        // A pixel of grace: a line box is rounded.
        expect(next.top + 1, `${row.text} / ${next.text}`).toBeGreaterThanOrEqual(row.bottom)
      }
    }
    for (const line of lines) {
      expect(line.right, line.text).toBeLessThanOrEqual(1200 - 48)
    }
  })

  it('keeps a source’s name on one line where a smaller size does it, because the shelf needs the room', async () => {
    const card = { ...SOURCE, name: 'SideStore Team Picks' }
    const lines = linesOf(await renderer.measure(ogCard(card), { width: 1200, height: 630 }))

    expect(lines.map((line) => line.text)).toContain('SideStore Team Picks')
  })
})
