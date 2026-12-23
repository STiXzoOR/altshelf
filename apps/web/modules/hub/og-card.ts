/**
 * The one card all three Open Graph images render.
 *
 * A node tree rather than JSX, because Takumi renders its own layout tree — it is not a browser and there is no
 * DOM behind it. One card for the site, a source and an app: three different subtitles over the same lockup, so
 * a link to any page on AltShelf is recognisable as AltShelf before it is read.
 */
import { container, image, type Node, rgba, text } from '@takumi-rs/helpers'
import { brandIconSvg } from '@altshelf/ui/brand/icon'

/** §7.7 fixes the size. Every scraper crops to its own aspect ratio from this one. */
export const OG_SIZE = { width: 1200, height: 630 } as const

/**
 * The key colour, as Takumi needs it.
 *
 * `--primary` in `packages/ui/src/styles/globals.css` is the definition and this is a copy of it, because Takumi
 * renders outside a browser and cannot read a stylesheet. `__tests__/conventions/og-tint.test.ts` fails when the
 * two drift, which is what keeps the stylesheet authoritative.
 */
export const KEY_COLOUR = '#007276'

/** The side of the icon that stands before the words. */
const ICON_SIZE = 120

const ICON_SVG = brandIconSvg({ appearance: 'default', shape: 'squircle', samples: 64 })
const ICON_SRC = `data:image/svg+xml;base64,${Buffer.from(ICON_SVG).toString('base64')}`

/** How long a title may be before it is cut. Beyond this it wraps into the subtitle and the card stops reading. */
const TITLE_LIMIT = 60

interface OgCardProps {
  title: string
  subtitle: string
  /** The publisher's own colour, when the feed declared one. */
  tint?: string
}

/** `#rrggbb` as the renderer's colour. Anything else falls back, rather than throwing on a feed's odd string. */
function colour(value: string): ReturnType<typeof rgba> {
  const parsed = /^#([0-9a-f]{6})$/i.exec(value.trim())
  if (parsed?.[1] === undefined) {
    return colour(KEY_COLOUR)
  }
  const rgb = Number.parseInt(parsed[1], 16)
  // eslint-disable-next-line no-bitwise -- the three channels are bytes of one integer; this is the arithmetic.
  return rgba((rgb >> 16) & 255, (rgb >> 8) & 255, rgb & 255, 255)
}

/** A title longer than the card can show, cut on a word rather than mid-syllable. */
export function truncate(title: string, limit = TITLE_LIMIT): string {
  if (title.length <= limit) {
    return title
  }
  const cut = title.slice(0, limit)
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > limit / 2 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`
}

export function ogCard(props: OgCardProps): Node {
  return container({
    style: {
      width: OG_SIZE.width,
      height: OG_SIZE.height,
      backgroundColor: colour(props.tint ?? KEY_COLOUR),
      // Takumi lays a container out as running text until it is told to be a flex one.
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'flex-end',
      padding: 72,
      gap: 40
    },
    children: [
      image({ src: ICON_SRC, width: ICON_SIZE, height: ICON_SIZE, style: { flexShrink: 0 } }),
      container({
        style: { display: 'flex', flexDirection: 'column', flex: 1, minWidth: 0, gap: 16 },
        children: [
          text(truncate(props.title), { fontSize: 84, lineHeight: 1.05, color: rgba(255, 255, 255, 255) }),
          text(props.subtitle, { fontSize: 36, color: rgba(255, 255, 255, 214) }),
          text('altshelf.app', { fontSize: 28, color: rgba(255, 255, 255, 168) })
        ]
      })
    ]
  })
}
