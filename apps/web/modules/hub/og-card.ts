/**
 * The share cards: what a link to a page of AltShelf looks like in a chat.
 *
 * A node tree rather than JSX, because Takumi renders its own layout tree — it is not a browser and there is no DOM
 * behind it. Four shapes, one lockup and one ground, so a link to any page is recognisable as AltShelf before it is
 * read. Nothing here fetches: `og-image.ts` brings the pictures, and an address in this tree would be asked for by the
 * renderer itself, past every rule the site has about whom it asks.
 */
import { container, image, type Node, text } from '@takumi-rs/helpers'
import { fitToSrgb, toOklchParts } from '@altshelf/core/colors'
import { brandIconSvg } from '@altshelf/ui/brand/icon'
import { BRAND_PALETTE } from '@altshelf/ui/brand/palette'
import { WORDMARK } from '@altshelf/ui/brand/wordmark-path'
import { tintPair } from '@/lib/tint'
import { OG_SIZE } from '@/modules/hub/og-address'
import { CARD_FONT } from '@/modules/hub/og-renderer'
import { plain, truncate } from '@/modules/hub/og-words'

/** One app's or one source's icon. Without a picture it is the first letter of its name on a tile, as on a page. */
export interface OgIcon {
  name: string
  /** Where the publisher serves it. */
  url?: string
  /** The file itself, once `og-image.ts` has it. */
  picture?: Uint8Array
}

/** A sentence of the site's with a publisher's name in it, and the one to say where that name cannot be drawn. */
interface NamedLine {
  name: string
  words: string
  nameless: string
}

/** `nameless` is the title of a card whose name neither font can draw. No other line of a publisher's takes its place. */
export type OgCard =
  | {
      shape: 'app'
      icon: OgIcon
      name: string
      nameless: string
      subtitle?: string
      /** The name of the source it comes from. */
      source?: string
      /** Its category, in words. */
      category?: string
      tint?: string
    }
  | {
      shape: 'source'
      icon: OgIcon
      name: string
      nameless: string
      /** What a reviewer decided about it, and how much it carries. */
      trust: string
      icons: readonly OgIcon[]
      tint?: string
    }
  | { shape: 'list'; title: string; nameless?: string; count?: string; icons: readonly OgIcon[]; tint?: string }
  | { shape: 'page'; title: string; nameless?: string; line: string | NamedLine; tint?: string }

/** How many icons stand on a card's shelf. */
export const SOURCE_ICONS = 5
export const LIST_ICONS = 8

/** The room around everything, and what it leaves across the card. */
const MARGIN = 72
const MEASURE = OG_SIZE.width - 2 * MARGIN

/**
 * White, solid. The ground is chosen so that solid white reads on it, so a quieter line is quieter by its size and its
 * weight and never by its opacity (DESIGN.md, Colors).
 */
const WORDS = '#ffffff'

/** The corner of an iOS icon, as a share of its side. */
const ICON_CORNER = 0.2237

/** What shows through an icon that is half transparent, and the whole of one that did not come. */
const TILE = 'rgb(255 255 255 / 0.16)'

const APP_ICON = 300
const SOURCE_ICON = 176
const SHELF_ICON = 112

/** Eight icons and the gaps between them are exactly the measure. */
const SHELF_GAP = (MEASURE - LIST_ICONS * SHELF_ICON) / (LIST_ICONS - 1)

const LOCKUP = 56

const MARK = brandIconSvg({ appearance: 'default', shape: 'squircle', variant: 'full', samples: 64 })
const MARK_SRC = `data:image/svg+xml;base64,${Buffer.from(MARK).toString('base64')}`

/** The wordmark, as tall as 36px type: its outline is drawn at 100 units to the em. */
const [, , WORD_WIDTH = 0, WORD_HEIGHT = 0] = WORDMARK.viewBox.split(' ').map((side) => Number(side) * 0.36)
const WORD = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${WORDMARK.viewBox}"><path fill="${WORDS}" d="${WORDMARK.d}"/></svg>`
const WORD_SRC = `data:image/svg+xml;base64,${Buffer.from(WORD).toString('base64')}`

/** The site's name under every card. */
function lockup(): Node {
  return container({
    style: { display: 'flex', alignItems: 'center', gap: 16, flexShrink: 0 },
    children: [
      image({
        src: MARK_SRC,
        width: LOCKUP,
        height: LOCKUP,
        // A hairline, or the icon's ink is lost on a card of the same ink.
        style: { borderRadius: LOCKUP * ICON_CORNER, boxShadow: `0 0 0 1px ${TILE}` }
      }),
      image({ src: WORD_SRC, width: WORD_WIDTH, height: WORD_HEIGHT })
    ]
  })
}

/** How much darker the foot of a publisher's ground is than its head. White reads better on it for that. */
const FOOT = 0.72

/** The publisher's colour, moved until white reads on it (`lib/tint.ts`), or the ink of the brand's own icon. */
function groundOf(tint: string | undefined): string {
  const ink = BRAND_PALETTE.default
  const head = tintPair(tint)?.tint
  const parts = head === undefined ? null : toOklchParts(head)
  // A darker colour holds less chroma, so the foot is fitted again or its hue turns.
  const foot = parts === null ? null : fitToSrgb(`oklch(${Number((parts.l * FOOT).toFixed(4))} ${parts.c} ${parts.h})`)
  return head === undefined || foot === null
    ? `linear-gradient(165deg, ${ink.groundTop.oklch}, ${ink.groundBottom.oklch})`
    : `linear-gradient(165deg, ${head}, ${foot})`
}

/** The title of a card: the name, or what the site says where it cannot be drawn. */
const titleOf = (name: string, nameless: string | undefined, missing: ReadonlySet<string>): string =>
  plain(name, missing) || (nameless ?? '')

const lineOf = (line: string | NamedLine, missing: ReadonlySet<string>): string => {
  if (typeof line === 'string') {
    return line
  }
  return plain(line.name, missing) === '' ? line.nameless : line.words
}

/** The first letter that can be drawn, or none. */
const initialOf = (name: string, missing: ReadonlySet<string>): string =>
  (/[\p{L}\p{N}]/u.exec(plain(name, missing))?.[0] ?? '').toUpperCase()

/** Whether there is anything to put on an icon's tile. One with nothing on it looks broken. */
const isDrawn = (icon: OgIcon, missing: ReadonlySet<string>): boolean =>
  icon.picture !== undefined || initialOf(icon.name, missing) !== ''

function iconOf(icon: OgIcon, side: number, missing: ReadonlySet<string>): Node {
  const box = { width: side, height: side, borderRadius: Math.round(side * ICON_CORNER), flexShrink: 0 }
  const shadow = `0 ${Math.round(side * 0.05)}px ${Math.round(side * 0.14)}px rgb(0 0 0 / 0.3)`
  if (icon.picture !== undefined) {
    return image({
      src: icon.picture,
      width: side,
      height: side,
      style: { ...box, objectFit: 'cover', backgroundColor: TILE, boxShadow: shadow }
    })
  }
  return container({
    style: { ...box, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: TILE },
    children: [
      text(initialOf(icon.name, missing), {
        fontSize: Math.round(side * 0.46),
        fontWeight: 600,
        lineHeight: 1,
        color: WORDS
      })
    ]
  })
}

interface WordsOptions {
  width: number
  /** The sizes the first line may take, largest first. */
  sizes: readonly number[]
  /** How many lines the title should keep to. A long one takes more, at the smallest size. */
  titleLines: 1 | 2
  /** How many lines what follows the title may take, in the same order. */
  lines: readonly number[]
}

/** The widest a letter of the bold title is on average, as a share of its size. Measured generously. */
const LETTER = 0.58

/** How much of two lines a title fills before it needs a third: words do not break where a line ends. */
const TWO_LINES = 1.8

/** The largest of the sizes at which a title takes the lines it may and breaks no word, or the smallest. */
function titleSize(title: string, options: WordsOptions): number {
  const longest = Math.max(...title.split(' ').map((word) => word.length))
  const room = options.width * (options.titleLines === 1 ? 1 : TWO_LINES)
  return (
    options.sizes.find((size) => title.length * LETTER * size <= room && longest * LETTER * size <= options.width) ??
    options.sizes.at(-1) ??
    0
  )
}

/** The words of a card in a column. A line with nothing left to draw is left out. */
function wordsOf(words: readonly (string | undefined)[], options: WordsOptions, missing: ReadonlySet<string>): Node {
  const drawn = words
    .map((line, index) => ({ line: plain(line ?? '', missing), clamp: options.lines[index - 1] ?? 1 }))
    .filter((entry) => entry.line !== '')
  const title = truncate(drawn[0]?.line ?? '')

  return container({
    style: { display: 'flex', flexDirection: 'column', width: options.width, minWidth: 0 },
    children: drawn.map((entry, index) =>
      index === 0
        ? text(title, {
            display: 'block',
            fontSize: titleSize(title, options),
            fontWeight: 700,
            lineHeight: 1.08,
            letterSpacing: '-0.02em',
            lineClamp: 3,
            overflowWrap: 'anywhere',
            textWrap: 'balance',
            color: WORDS
          })
        : text(entry.line, {
            display: 'block',
            marginTop: index === 1 ? 20 : 16,
            fontSize: index === 1 ? 36 : 30,
            fontWeight: index === 1 ? 400 : 500,
            lineHeight: 1.3,
            lineClamp: entry.clamp,
            textWrap: 'balance',
            overflowWrap: 'anywhere',
            color: WORDS
          })
    )
  })
}

const SHELF = 'rgb(255 255 255 / 0.24)'

/** Icons standing on a shelf, as the tiles in the cabinet do. */
function shelfOf(row: readonly OgIcon[], missing: ReadonlySet<string>): Node[] {
  const icons = row.filter((icon) => isDrawn(icon, missing))
  return icons.length === 0
    ? []
    : [
        container({
          // As wide as what stands on it: a long shelf with three icons looks like one nobody stocked.
          style: { display: 'flex', flexDirection: 'column', alignSelf: 'flex-start', marginTop: 36 },
          children: [
            container({
              style: { display: 'flex', gap: SHELF_GAP },
              children: icons.map((icon) => iconOf(icon, SHELF_ICON, missing))
            }),
            container({
              style: { marginTop: 12, height: 8, borderRadius: 4, backgroundColor: SHELF },
              children: []
            })
          ]
        })
      ]
}

/** An icon with the words beside it, or the words alone. */
function lead(icon: OgIcon, side: number, missing: ReadonlySet<string>, words: (width: number) => Node): Node {
  if (!isDrawn(icon, missing)) {
    return words(MEASURE)
  }
  const gap = side === APP_ICON ? 56 : 44
  return container({
    style: { display: 'flex', alignItems: 'center', gap },
    children: [iconOf(icon, side, missing), words(MEASURE - side - gap)]
  })
}

function bodyOf(card: OgCard, missing: ReadonlySet<string>): Node[] {
  switch (card.shape) {
    case 'app': {
      const origin = [card.category, card.source]
        .map((words) => plain(words ?? '', missing))
        .filter((words) => words !== '')
        .join(' · ')
      return [
        lead(card.icon, APP_ICON, missing, (width) =>
          wordsOf(
            [titleOf(card.name, card.nameless, missing), card.subtitle, origin],
            { width, sizes: [96, 84, 72, 60], titleLines: 2, lines: [2, 1] },
            missing
          )
        )
      ]
    }
    case 'source':
      return [
        lead(card.icon, SOURCE_ICON, missing, (width) =>
          wordsOf(
            [titleOf(card.name, card.nameless, missing), card.trust],
            { width, sizes: [84, 76, 68, 60, 52], titleLines: 1, lines: [1] },
            missing
          )
        ),
        ...shelfOf(card.icons.slice(0, SOURCE_ICONS), missing)
      ]
    case 'list':
      return [
        wordsOf(
          [titleOf(card.title, card.nameless, missing), card.count],
          { width: MEASURE, sizes: [112, 88, 64], titleLines: 1, lines: [1] },
          missing
        ),
        ...shelfOf(card.icons.slice(0, LIST_ICONS), missing)
      ]
    case 'page':
      return [
        wordsOf(
          [titleOf(card.title, card.nameless, missing), lineOf(card.line, missing)],
          { width: MEASURE, sizes: [112, 96, 80, 64], titleLines: 2, lines: [3] },
          missing
        )
      ]
  }
}

/**
 * A card as the renderer takes it. `missing` holds the graphemes its fonts cannot draw, which `og-image.ts` asks it for.
 */
export function ogCard(card: OgCard, missing: ReadonlySet<string> = new Set()): Node {
  return container({
    style: {
      width: OG_SIZE.width,
      height: OG_SIZE.height,
      fontFamily: CARD_FONT,
      backgroundImage: groundOf('tint' in card ? card.tint : undefined),
      // Takumi lays a container out as running text until it is told to be a flex one.
      display: 'flex',
      flexDirection: 'column',
      padding: `${MARGIN - 12}px ${MARGIN}px`,
      gap: 32
    },
    children: [
      container({
        style: { display: 'flex', flexDirection: 'column', justifyContent: 'center', flex: 1, minHeight: 0 },
        children: bodyOf(card, missing)
      }),
      lockup()
    ]
  })
}
