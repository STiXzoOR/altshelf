/**
 * Source tints, in oklch.
 *
 * A source's `tintColor` arrives as hex, because that is what the AltStore feed format specifies and we do not get
 * to change what other people publish. It is canonicalised to `oklch()` immediately and everything downstream -
 * the database, the interface, `brand.css`, the design document - speaks oklch, the same as the token stylesheet.
 *
 * Working in oklch is not cosmetic. `readableTint` has to darken or lighten a brand colour until it is legible on
 * the page background; doing that by mixing towards black in sRGB desaturates the colour and drags its hue, so a
 * source's orange arrives on the page as a muddy brown. In oklch only L moves, and the hue and chroma the
 * publisher chose survive.
 *
 * WCAG contrast is defined over sRGB, so the ratio itself is computed after converting back. That is the one place
 * sRGB appears.
 */

const HEX = /^#?([0-9a-fA-F]{6})$/
const OKLCH = /^oklch\(\s*([\d.]+%?)\s+([\d.]+)\s+([\d.]+)\s*\)$/

const FALLBACK = 'oklch(0.556 0.222 258.3)'
/** The page grounds from `globals.css`, so contrast here matches what a reader actually sees. */
const BACKGROUND = { light: 'oklch(1 0 0)', dark: 'oklch(0.145 0 0)' } as const
const AA_BODY_TEXT = 4.5

export type Scheme = keyof typeof BACKGROUND

export interface Oklch {
  /** Perceptual lightness, 0 to 1. */
  l: number
  /** Chroma, 0 to about 0.4 in practice. */
  c: number
  /** Hue angle in degrees. */
  h: number
}

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value))
const round = (value: number, places: number): number => Number(value.toFixed(places))

const toLinear = (channel: number): number =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4

const fromLinear = (channel: number): number =>
  channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055

/** Linear sRGB to Oklab to oklch, per Björn Ottosson's definition. */
function rgbToOklch(r: number, g: number, b: number): Oklch {
  const lr = toLinear(r)
  const lg = toLinear(g)
  const lb = toLinear(b)

  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)

  const labL = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s
  const labA = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const labB = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s

  const chroma = Math.hypot(labA, labB)
  const hue = chroma < 1e-6 ? 0 : ((Math.atan2(labB, labA) * 180) / Math.PI + 360) % 360

  return { l: labL, c: chroma, h: hue }
}

/** oklch back to sRGB, clamped into gamut. Only used to compute a WCAG ratio. */
function oklchToRgb({ l, c, h }: Oklch): [number, number, number] {
  const radians = (h * Math.PI) / 180
  const labA = c * Math.cos(radians)
  const labB = c * Math.sin(radians)

  const lc = (l + 0.3963377774 * labA + 0.2158037573 * labB) ** 3
  const mc = (l - 0.1055613458 * labA - 0.0638541728 * labB) ** 3
  const sc = (l - 0.0894841775 * labA - 1.291485548 * labB) ** 3

  return [
    clamp(fromLinear(4.0767416621 * lc - 3.3077115913 * mc + 0.2309699292 * sc), 0, 1),
    clamp(fromLinear(-1.2684380046 * lc + 2.6097574011 * mc - 0.3413193965 * sc), 0, 1),
    clamp(fromLinear(-0.0041960863 * lc - 0.7034186147 * mc + 1.707614701 * sc), 0, 1)
  ]
}

const format = ({ l, c, h }: Oklch): string => `oklch(${round(l, 4)} ${round(c, 4)} ${round(h, 2)})`

/**
 * Reads a tint in any form we might be handed and returns oklch, or `null`.
 *
 * Hex is accepted because feeds publish hex. oklch is accepted so that a value already canonicalised round-trips.
 */
export function parseTint(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const text = value.trim()

  const oklch = OKLCH.exec(text)
  if (oklch !== null) {
    const lightness = oklch[1]!.endsWith('%') ? Number.parseFloat(oklch[1]!) / 100 : Number.parseFloat(oklch[1]!)
    return format({ l: clamp(lightness, 0, 1), c: Number.parseFloat(oklch[2]!), h: Number.parseFloat(oklch[3]!) })
  }

  const hex = HEX.exec(text)
  if (hex === null) {
    return null
  }

  const digits = hex[1]!
  const [r, g, b] = [0, 2, 4].map((offset) => Number.parseInt(digits.slice(offset, offset + 2), 16) / 255)
  return format(rgbToOklch(r!, g!, b!))
}

function toOklch(value: string): Oklch {
  const match = OKLCH.exec(parseTint(value) ?? FALLBACK) ?? OKLCH.exec(FALLBACK)!
  return { l: Number.parseFloat(match[1]!), c: Number.parseFloat(match[2]!), h: Number.parseFloat(match[3]!) }
}

const relativeLuminance = (color: string): number => {
  const [r, g, b] = oklchToRgb(toOklch(color))
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b)
}

/** The WCAG contrast ratio between two colours, from 1 to 21. Defined over sRGB, so both are converted first. */
export function contrast(a: string, b: string): number {
  const [high, low] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x)
  return (high! + 0.05) / (low! + 0.05)
}

/**
 * The tint, moved along the lightness axis only until it reaches 4.5:1 against the page background.
 *
 * Hue and chroma are untouched, so the result is recognisably the publisher's colour. A tint that already
 * contrasts is returned unchanged.
 */
export function readableTint(tint: string, scheme: Scheme): string {
  const background = BACKGROUND[scheme]
  const start = toOklch(tint)
  const canonical = format(start)

  if (contrast(canonical, background) >= AA_BODY_TEXT) {
    return canonical
  }

  // Light scheme: darken towards 0. Dark scheme: lighten towards 1.
  const target = scheme === 'light' ? 0 : 1

  for (let step = 1; step <= 100; step += 1) {
    const l = start.l + (target - start.l) * (step / 100)
    const candidate = format({ ...start, l: clamp(l, 0, 1) })
    if (contrast(candidate, background) >= AA_BODY_TEXT) {
      return candidate
    }
  }

  return format({ ...start, l: target })
}
