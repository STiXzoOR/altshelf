import { describe, expect, it } from 'vitest'
import { contrast, parseTint, readableTint } from '../src/colors.ts'

const OKLCH = /^oklch\([\d.]+ [\d.]+ [\d.]+\)$/

describe('parseTint', () => {
  // Feeds publish hex because the AltStore format says so. Everything past this function speaks oklch.
  it('canonicalises hex into oklch', () => {
    expect(parseTint('#FFFFFF')).toBe('oklch(1 0 0)')
    expect(parseTint('#000000')).toBe('oklch(0 0 0)')
  })

  it.each(['#1A2B3C', '1A2B3C', '#1a2b3c', '  #1a2b3c  '])('accepts %s', (input) => {
    expect(parseTint(input)).toMatch(OKLCH)
  })

  it('reads the same colour from either spelling of hex', () => {
    expect(parseTint('1a2b3c')).toBe(parseTint('#1A2B3C'))
  })

  it('round-trips a value that is already oklch', () => {
    const once = parseTint('#E4572E')!
    expect(parseTint(once)).toBe(once)
  })

  it('accepts a percentage lightness', () => {
    expect(parseTint('oklch(50% 0.1 200)')).toBe('oklch(0.5 0.1 200)')
  })

  it.each(['#123', '#12345', '#1234567', 'rebeccapurple', 'rgb(1,2,3)', '', '#GGHHII', 'oklch(bad)'])(
    'rejects %s',
    (input) => {
      expect(parseTint(input)).toBeNull()
    }
  )

  it.each([[null], [undefined], [42], [{}]])('rejects the non-string %s', (input) => {
    expect(parseTint(input)).toBeNull()
  })
})

describe('contrast', () => {
  it('is 21 for black on white', () => {
    expect(contrast('oklch(0 0 0)', 'oklch(1 0 0)')).toBeCloseTo(21, 1)
  })

  it('is 1 for a colour against itself', () => {
    expect(contrast('#1A2B3C', '#1A2B3C')).toBeCloseTo(1, 5)
  })

  it('does not care which way round the arguments go', () => {
    expect(contrast('#FFFFFF', '#333333')).toBeCloseTo(contrast('#333333', '#FFFFFF'), 10)
  })
})

describe('readableTint', () => {
  const WHITE = 'oklch(1 0 0)'
  const DARK = 'oklch(0.145 0 0)'
  const hueOf = (color: string) => Number(/oklch\([\d.]+ [\d.]+ ([\d.]+)\)/.exec(color)![1])
  const chromaOf = (color: string) => Number(/oklch\([\d.]+ ([\d.]+) [\d.]+\)/.exec(color)![1])

  it('darkens a pale tint until it is readable on white', () => {
    expect(contrast(readableTint('#FFE000', 'light'), WHITE)).toBeGreaterThanOrEqual(4.5)
  })

  it('lightens a dark tint until it is readable on the dark background', () => {
    expect(contrast(readableTint('#0A0A0A', 'dark'), DARK)).toBeGreaterThanOrEqual(4.5)
  })

  it('leaves a tint that already contrasts alone', () => {
    const navy = parseTint('#0000AA')!
    expect(readableTint('#0000AA', 'light')).toBe(navy)
  })

  // This is the reason for working in oklch rather than mixing towards black in sRGB: only lightness moves, so a
  // publisher's orange stays orange instead of turning into a muddy brown.
  it('moves lightness only, keeping the hue and chroma the publisher chose', () => {
    const original = parseTint('#FF9500')!
    const adjusted = readableTint('#FF9500', 'light')
    expect(adjusted).not.toBe(original)
    expect(hueOf(adjusted)).toBeCloseTo(hueOf(original), 6)
    expect(chromaOf(adjusted)).toBeCloseTo(chromaOf(original), 6)
  })

  it('returns a usable tint for an unparseable value rather than throwing', () => {
    expect(readableTint('nonsense', 'light')).toMatch(OKLCH)
  })

  it('is idempotent: adjusting an already-adjusted tint changes nothing', () => {
    const once = readableTint('#FFE000', 'light')
    expect(readableTint(once, 'light')).toBe(once)
  })
})

describe('contrast on a screen', () => {
  it('measures the colour a screen shows, not the one outside its gamut', () => {
    // Review against the preview, 2026-09-04: a red just outside sRGB read 4.50 unmapped and 4.29 once the browser
    // clipped it, so white on it failed the check the pair was built to pass. Chrome clips to sRGB; Safari reduces
    // chroma; the ratio is the lower of the two, so it holds on both.
    expect(contrast('oklch(0.6 0.26 29)', 'oklch(1 0 0)')).toBeLessThan(4.35)
    expect(contrast('oklch(0.6 0.26 29)', 'oklch(1 0 0)')).toBeGreaterThan(4.2)
  })

  it('changes nothing for a colour already inside sRGB', () => {
    expect(contrast('oklch(0.55 0.15 250)', 'oklch(1 0 0)')).toBeCloseTo(4.855, 2)
  })
})

describe('readableTint on a screen', () => {
  it('darkens a red outside sRGB until white reads on what a screen shows', () => {
    const tint = readableTint('oklch(0.6 0.26 29)', 'light')
    expect(contrast(tint, 'oklch(1 0 0)')).toBeGreaterThanOrEqual(4.5)
  })
})
