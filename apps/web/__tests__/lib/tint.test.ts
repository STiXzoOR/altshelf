import { describe, expect, it } from 'vitest'
import { contrast, fitToSrgb, toOklchParts } from '@altshelf/core/colors'
import { tintPair, tintStyle } from '@/lib/tint'

/**
 * The one way a publisher's colour reaches a page (ADR 0040).
 *
 * The ground is the publisher's; the foreground is ours to choose, and it is chosen once, on the server, so that
 * white words over a pale yellow are never the reader's problem. The hue survives every adjustment, and the chroma as far as
 * sRGB holds it, because a darkened orange must still read as that publisher's orange.
 */
const WHITE = 'oklch(1 0 0)'
const BLACK = 'oklch(0 0 0)'

/** The App Store's transparent pill: white at a quarter over the tint, mixed in oklch as the browser's `/25` is. */
function pillGround(tint: string): string {
  const parts = toOklchParts(tint)
  if (parts === null) {
    throw new Error(`not a tint: ${tint}`)
  }
  return `oklch(${parts.l + (1 - parts.l) * 0.25} ${parts.c * 0.75} ${parts.h})`
}

describe('tintPair', () => {
  it('keeps a dark tint and puts white on it', () => {
    expect(tintPair('oklch(0.4 0.15 260)')).toEqual({ tint: 'oklch(0.4 0.15 260)', foreground: WHITE })
  })

  it('never answers black: a hero reads white, as the App Store does', () => {
    // Either white or black always reaches 4.5:1 on any colour, so a rule that tried black second would never
    // darken anything and a pale tint would get a dark-text hero. The foreground is white and the ground moves.
    expect(tintPair('oklch(0.95 0.05 100)')?.foreground).toBe(WHITE)
    expect(tintPair('oklch(0.95 0.05 100)')?.foreground).not.toBe(BLACK)
  })

  it('darkens a bright tint at its own hue, until white reads on it', () => {
    const pair = tintPair('oklch(0.72 0.19 60)')

    expect(pair?.foreground).toBe(WHITE)
    expect(contrast(pair?.tint ?? '', WHITE)).toBeGreaterThanOrEqual(4.5)
    expect(toOklchParts(pair?.tint ?? '')).toMatchObject({ h: 60 })
    expect(toOklchParts(pair?.tint ?? '')?.l).toBeLessThan(0.72)
  })

  it('stops as soon as white reads on the pill, so the tint is darkened no more than it has to be', () => {
    const pair = tintPair('oklch(0.72 0.19 60)')
    const parts = toOklchParts(pair?.tint ?? '')
    const lighter = `oklch(${(parts?.l ?? 0) + 0.02} ${parts?.c ?? 0} ${parts?.h ?? 0})`

    expect(contrast(pillGround(pair?.tint ?? ''), WHITE)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(pillGround(lighter), WHITE)).toBeLessThan(4.5)
  })

  it('darkens a tint white reads on until white on the transparent pill reads too (2026-09-07)', () => {
    // A teal white reads on, a step lighter than the key colour: but the hero's pill is white at a quarter over it
    // and white on that scored 2.98 in the audit. The rule is the pill's.
    const teal = 'oklch(0.5 0.0888 198.88)'
    expect(contrast(teal, WHITE)).toBeGreaterThanOrEqual(4.5)

    const pair = tintPair(teal)

    expect(toOklchParts(pair?.tint ?? '')?.l).toBeLessThan(0.5)
    expect(contrast(pillGround(pair?.tint ?? ''), WHITE)).toBeGreaterThanOrEqual(4.5)
  })

  it('accepts the hex a feed publishes and answers oklch', () => {
    expect(tintPair('#7c3aed')?.tint).toMatch(/^oklch\(/)
  })

  it('answers undefined for nothing, so a page falls back to the key colour', () => {
    expect(tintPair(undefined)).toBeUndefined()
    expect(tintPair('not a colour')).toBeUndefined()
  })
})

describe('tintStyle', () => {
  it('exposes the pair as the two custom properties a hero sets', () => {
    expect(tintStyle('oklch(0.4 0.15 260)')).toEqual({
      '--tint': 'oklch(0.4 0.15 260)',
      '--tint-foreground': WHITE
    })
  })

  it('sets nothing when there is no tint, so the stylesheet default shows through', () => {
    expect(tintStyle(undefined)).toBeUndefined()
  })
})

describe('the pair on a screen', () => {
  it('darkens a red outside sRGB until white reads on the clipped colour a browser shows', () => {
    // Review against the preview, 2026-09-04: a news card on a feed's red measured 4.43 in axe.
    const pair = tintPair('oklch(0.6 0.26 29)')

    expect(pair).toBeDefined()
    expect(contrast(pair?.tint ?? '', 'oklch(1 0 0)')).toBeGreaterThanOrEqual(4.5)
    expect(Number(/oklch\(([\d.]+)/.exec(pair?.tint ?? '')?.[1])).toBeLessThan(0.6)
  })
})

describe('the hue of the pair on an sRGB screen', () => {
  // A browser there clips each channel of a colour outside sRGB, which turns its hue: Delta's violet read magenta.
  it.each([
    ['Delta', 'oklch(0.5498 0.2718 297.43)'],
    ['SideStore', 'oklch(0.5702 0.2925 306.18)'],
    ['a yellow', 'oklch(0.8479 0.1736 86.06)'],
    ['a tint that needs no darkening', 'oklch(0.35 0.25 150)']
  ])('is the publisher’s own for %s', (_name, value) => {
    const tint = tintPair(value)?.tint ?? ''

    expect(fitToSrgb(tint)).toBe(tint)
    expect(toOklchParts(tint)?.h).toBe(toOklchParts(value)?.h)
    expect(contrast(pillGround(tint), WHITE)).toBeGreaterThanOrEqual(4.5)
  })

  it('is what was asked for at every hue, and white still reads on the pill', () => {
    for (let hue = 0; hue < 360; hue += 5) {
      for (const [l, c] of [
        [0.4, 0.3],
        [0.6, 0.25],
        [0.85, 0.18]
      ]) {
        const tint = tintPair(`oklch(${l} ${c} ${hue})`)?.tint ?? ''

        expect(fitToSrgb(tint), tint).toBe(tint)
        expect(toOklchParts(tint)?.h, tint).toBe(hue)
        expect(contrast(pillGround(tint), WHITE), tint).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})
