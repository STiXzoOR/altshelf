/**
 * Source tints.
 *
 * A source's `tintColor` is a brand colour chosen for a logo. Using it directly as text on the page background is
 * how tinted headings become unreadable, so `readableTint` moves it towards black or white until it clears WCAG AA
 * for body text. Ported from the predecessor's site, where the rule was established.
 */

const HEX = /^#?([0-9a-fA-F]{6})$/
const FALLBACK = '#007AFF'
const BACKGROUND = { light: '#FFFFFF', dark: '#1C1C1E' } as const
const TOWARDS = { light: '#000000', dark: '#FFFFFF' } as const
const AA_BODY_TEXT = 4.5

export type Scheme = keyof typeof BACKGROUND

/** `#RRGGBB` uppercase, or `null` when the value is not a six-digit hex colour. */
export function parseTint(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null
  }
  const match = HEX.exec(value.trim())
  return match === null ? null : `#${match[1]!.toUpperCase()}`
}

const channels = (hex: string): number[] => {
  const parsed = parseTint(hex) ?? FALLBACK
  return [1, 3, 5].map((index) => Number.parseInt(parsed.slice(index, index + 2), 16))
}

const toHex = (values: number[]): string =>
  `#${values
    .map((value) =>
      Math.round(Math.max(0, Math.min(255, value)))
        .toString(16)
        .padStart(2, '0')
        .toUpperCase()
    )
    .join('')}`

const luminance = (hex: string): number => {
  const [r, g, b] = channels(hex).map((value) => {
    const channel = value / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

/** The WCAG contrast ratio between two colours, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high! + 0.05) / (low! + 0.05)
}

const mix = (from: string, to: string, amount: number): string => {
  const a = channels(from)
  const b = channels(to)
  return toHex(a.map((value, index) => value + (b[index]! - value) * amount))
}

/**
 * The tint, darkened in the light scheme or lightened in the dark one, just enough to reach 4.5:1 against the page
 * background. A tint that already contrasts is returned unchanged.
 */
export function readableTint(tint: string, scheme: Scheme): string {
  const background = BACKGROUND[scheme]
  let result = parseTint(tint) ?? FALLBACK

  for (let amount = 0; amount <= 1 && contrast(result, background) < AA_BODY_TEXT; amount += 0.05) {
    result = mix(parseTint(tint) ?? FALLBACK, TOWARDS[scheme], amount)
  }

  return result
}
