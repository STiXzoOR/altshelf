import { parseTint, toSrgbParts } from '@altshelf/core/colors'
import { cornerColours } from '@/lib/four-corner'
import { tintPair } from '@/lib/tint'

/**
 * The colour at a page's very top, for `PageTop` to give to the body: Safari on an iPhone paints that behind the clock
 * while the page is at its top.
 *
 * A page cannot read its own pixels, so this lays the layers a header or a wash is painted from over each other, the
 * way the browser does. An icon's colours are the one thing it does not know: it takes the publisher's colour for them,
 * and a middle grey where there is none. A wash is nearly right for any icon. A header is brought to this colour at its
 * edge.
 *
 * It runs on the server, once for each header or card.
 */

/** What the classes and the stylesheet paint with. `page-top.test.ts` keeps the two equal. */
export const PAINTED = {
  /** The stylesheet's `--tint` where no publisher sets one. */
  key: 'oklch(0.48 0.0855 198.88)',
  /** `hero-frame.tsx`, over the icon. The shade is what it is at the top. */
  header: { corners: 0.6, veil: 0.25, shade: 0.4, saturation: { tinted: 3.25, plain: 2 } },
  /** `ambient-art` and `ambient-glow`. */
  wash: { art: 0.2, glow: 0.9, contrast: 0.6, brightness: 0.38 },
  /** `ambient-veil`. */
  veil: { light: { colour: 'oklch(0.97 0.002 286)', alpha: 0.62 }, dark: { colour: 'oklch(0 0 0)', alpha: 0.45 } }
} as const

type Channels = readonly [number, number, number]

const GREY: Channels = [0.5, 0.5, 0.5]
const BLACK: Channels = [0, 0, 0]

const each = (colour: Channels, change: (channel: number, index: 0 | 1 | 2) => number): Channels => [
  change(colour[0], 0),
  change(colour[1], 1),
  change(colour[2], 2)
]

const clip = (channel: number): number => Math.min(1, Math.max(0, channel))

const channelsOf = (colour: string): Channels => toSrgbParts(colour) ?? BLACK

const format = (colour: Channels): string => {
  const hex = colour.map((channel) =>
    Math.round(clip(channel) * 255)
      .toString(16)
      .padStart(2, '0')
  )
  return parseTint(hex.join('')) ?? PAINTED.key
}

/** `top` at `alpha` over an opaque `ground`. */
const over = (ground: Channels, top: Channels, alpha: number): Channels =>
  each(ground, (channel, index) => top[index] * alpha + channel * (1 - alpha))

/** What `saturate()` does, by the matrix the filter names. */
const saturate = (colour: Channels, amount: number): Channels => {
  const luma = 0.213 * colour[0] + 0.715 * colour[1] + 0.072 * colour[2]
  return each(colour, (channel) => clip(luma + amount * (channel - luma)))
}

interface HeaderPaint {
  /** The publisher's colour, as the header is given it. */
  tint?: string | undefined
  /** An icon is painted over the whole header. */
  hasArt: boolean
  /** The colours the header lays over that from its corners. */
  colours: readonly string[]
}

export function headerTop(paint: HeaderPaint): string {
  const layers = PAINTED.header
  const pair = tintPair(paint.tint)
  const amount = pair === undefined ? layers.saturation.plain : layers.saturation.tinted
  const ground = channelsOf(pair?.tint ?? PAINTED.key)
  // The two at the top, which meet half way.
  const [, right, , left] = cornerColours(paint.colours) ?? []
  const corner = left === undefined || right === undefined ? undefined : over(channelsOf(left), channelsOf(right), 0.5)

  if (paint.hasArt) {
    const field = pair === undefined ? GREY : ground
    const lit = corner === undefined ? field : over(field, corner, layers.corners)
    return format(saturate(over(over(lit, BLACK, layers.veil), BLACK, layers.shade), amount))
  }

  // Without an icon the filtered layers are partly clear, and the ground under them is not filtered.
  if (corner === undefined) {
    return format(over(ground, BLACK, layers.shade))
  }
  const cover = 1 - (1 - layers.corners) * (1 - layers.shade)
  const field = each(corner, (channel) => (channel * layers.corners * (1 - layers.shade)) / cover)
  return format(over(ground, saturate(field, amount), cover))
}

interface WashPaint {
  /** The publisher's colour, as the card is given it. */
  tint?: string | undefined
  /** The card's picture is painted over it. */
  hasArt: boolean
}

/** A colour for each scheme, because the veil over the wash is white in one and black in the other. */
export interface WashTop {
  light: string
  dark: string
}

/** The wash itself, before its veil. */
function litGround(paint: WashPaint): Channels {
  const layers = PAINTED.wash
  const pair = tintPair(paint.tint)
  const ground = channelsOf(pair?.tint ?? PAINTED.key)
  if (!paint.hasArt) {
    return ground
  }
  if (pair === undefined) {
    return over(ground, GREY, layers.art)
  }

  // A middle grey, through the picture's own filter, is the light the colour is dodged with.
  const light = (0.5 * layers.contrast + (1 - layers.contrast) / 2) * layers.brightness
  const dodged = each(ground, (channel) => clip(channel / (1 - light)))
  return over(ground, dodged, layers.glow)
}

export function washTop(paint: WashPaint): WashTop {
  const lit = litGround(paint)
  const veil = PAINTED.veil

  return {
    light: format(over(lit, channelsOf(veil.light.colour), veil.light.alpha)),
    dark: format(over(lit, channelsOf(veil.dark.colour), veil.dark.alpha))
  }
}
