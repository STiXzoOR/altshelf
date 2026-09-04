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
 * The colour maths is culori's, imported through `culori/fn` with only the four modes this needs registered, so
 * the bundle carries those conversions and nothing else. WCAG contrast is defined over sRGB and culori's
 * `wcagContrast` computes it.
 */
import {
  clampChroma,
  clampRgb,
  converter,
  formatCss,
  modeLrgb,
  modeOklab,
  modeOklch,
  modeRgb,
  parse as parseColor,
  // Renamed: culori's `useMode` registers a colour space, it is not a React hook. Under its own name the
  // rules-of-hooks lint reads a top-level call as a violation, which it is not.
  useMode as registerMode,
  wcagContrast
} from 'culori/fn'

// oklch converts through oklab and linear sRGB, so all four are needed for a round trip.
registerMode(modeRgb)
registerMode(modeLrgb)
registerMode(modeOklab)
registerMode(modeOklch)

const toOklch = converter('oklch')

/** The page grounds from `globals.css`, so contrast here matches what a reader actually sees. */
const BACKGROUND = { light: 'oklch(1 0 0)', dark: 'oklch(0.145 0 0)' } as const
const FALLBACK = 'oklch(0.556 0.222 258.3)'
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

const round = (value: number, places: number): number => Number(value.toFixed(places))

/** Rounded, so two runs of the generator produce the same bytes and a diff shows a real change. */
const format = ({ l, c, h }: Oklch): string => `oklch(${round(l, 4)} ${round(c, 4)} ${round(h, 2)})`

function read(value: string): Oklch | null {
  const parsed = parseColor(value)
  if (parsed === undefined) {
    return null
  }

  const converted = toOklch(parsed)
  if (converted === undefined) {
    return null
  }

  return { l: converted.l, c: converted.c, h: converted.h ?? 0 }
}

/**
 * Reads a tint in any form we might be handed and returns oklch, or `null`.
 *
 * culori accepts every CSS colour syntax; this deliberately narrows that to the two forms that can appear here -
 * hex, because feeds publish hex, and oklch, so a value already canonicalised round-trips. Accepting `red` or
 * `rgb(1,2,3)` from a feed would mean the database held colours in three notations.
 */
export function parseTint(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }

  const text = value.trim()
  const accepted = /^#?[0-9a-fA-F]{6}$/.test(text) || text.startsWith('oklch(')
  if (!accepted) {
    return null
  }

  const oklch = read(text.startsWith('oklch(') ? text : `#${text.replace(/^#/, '')}`)
  return oklch === null ? null : format(oklch)
}

/**
 * The WCAG contrast ratio between two colours as a screen shows them, from 1 to 21.
 *
 * An oklch colour can sit outside sRGB, and a browser maps it in before painting: Chrome clips each channel,
 * Safari reduces chroma. Measured on the unmapped colour, a saturated red reads 4.50 while the pixels on screen
 * read 4.29, and white on it fails the check the tint pair was built to pass. So both mappings are measured and
 * the lower ratio is the answer, which holds on either browser.
 */
export function contrast(a: string, b: string): number {
  const left = parseColor(parseTint(a) ?? a)
  const right = parseColor(parseTint(b) ?? b)
  if (left === undefined || right === undefined) {
    return wcagContrast(parseTint(a) ?? a, parseTint(b) ?? b)
  }
  return Math.min(
    wcagContrast(clampRgb(left), clampRgb(right)),
    wcagContrast(clampChroma(left, 'oklch'), clampChroma(right, 'oklch'))
  )
}

/**
 * The tint, moved along the lightness axis only until it reaches 4.5:1 against the page background.
 *
 * Hue and chroma are untouched, so the result is recognisably the publisher's colour. A tint that already
 * contrasts is returned unchanged.
 */
export function readableTint(tint: string, scheme: Scheme): string {
  const background = BACKGROUND[scheme]
  const start = read(parseTint(tint) ?? FALLBACK) ?? read(FALLBACK)!
  const canonical = format(start)

  if (contrast(canonical, background) >= AA_BODY_TEXT) {
    return canonical
  }

  // Light scheme: darken towards 0. Dark scheme: lighten towards 1.
  const target = scheme === 'light' ? 0 : 1

  for (let step = 1; step <= 100; step += 1) {
    const candidate = format({ ...start, l: start.l + (target - start.l) * (step / 100) })
    if (contrast(candidate, background) >= AA_BODY_TEXT) {
      return candidate
    }
  }

  return format({ ...start, l: target })
}

/** The oklch components, for callers that need the numbers rather than the string. */
export function toOklchParts(value: string): Oklch | null {
  const canonical = parseTint(value)
  return canonical === null ? null : read(canonical)
}

export { formatCss }
