import { converter, formatHex, parse } from 'culori'
import { describe, expect, it } from 'vitest'
import { BRAND_PALETTE } from '@altshelf/ui/brand/palette'

/**
 * Each colour is written twice, because the rasterisers that draw the icon read hex and people choose in OKLCH.
 * The OKLCH is the decision; this is what stops the hex becoming a second one.
 */
const colours = Object.entries(BRAND_PALETTE).flatMap(([appearance, parts]) =>
  Object.entries(parts).map(([part, colour]) => ({ name: `${appearance} ${part}`, colour }))
)

describe('the brand’s colours', () => {
  it('cover four parts in four appearances', () => {
    expect(colours).toHaveLength(16)
  })

  it.each(colours)('writes $name as the hex of its OKLCH', ({ colour }) => {
    const parsed = parse(colour.oklch)
    expect(parsed, colour.oklch).toBeDefined()

    expect(colour.hex).toBe(formatHex(converter('rgb')(parsed)))
  })

  it('are the ones the icon was chosen in', () => {
    expect(BRAND_PALETTE.default.groundTop.oklch).toBe('oklch(0.34 0.045 208)')
    expect(BRAND_PALETTE.default.groundBottom.oklch).toBe('oklch(0.17 0.03 222)')
    expect(BRAND_PALETTE.default.frame.oklch).toBe('oklch(0.93 0.075 168)')
    expect(BRAND_PALETTE.default.tiles.oklch).toBe('oklch(0.85 0.095 171)')
  })
})
