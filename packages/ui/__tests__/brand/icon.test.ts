import { describe, expect, it } from 'vitest'
import { brandIconSvg, type IconAppearance } from '@altshelf/ui/brand/icon'
import { markPaths } from '@altshelf/ui/brand/mark'
import { BRAND_PALETTE } from '@altshelf/ui/brand/palette'

const APPEARANCES: readonly IconAppearance[] = ['default', 'light', 'dark', 'tinted']

describe('the icon', () => {
  it('is a whole SVG document on a grid of 1024', () => {
    const svg = brandIconSvg({ appearance: 'default', shape: 'squircle' })

    expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" /)
    expect(svg).toContain('viewBox="0 0 1024 1024"')
    expect(svg).toMatch(/<\/svg>$/)
  })

  it('rounds its own corners as a squircle, and leaves them to the platform as a square', () => {
    expect(brandIconSvg({ appearance: 'default', shape: 'squircle' })).toContain('rx="229"')
    expect(brandIconSvg({ appearance: 'default', shape: 'square' })).not.toContain('rx=')
  })

  it.each(APPEARANCES)('paints the %s appearance from the palette, in the hex a rasteriser reads', (appearance) => {
    const svg = brandIconSvg({ appearance, shape: 'squircle' })
    const colours = BRAND_PALETTE[appearance]

    expect(svg).toContain(`stop-color="${colours.groundTop.hex}"`)
    expect(svg).toContain(`stop-color="${colours.groundBottom.hex}"`)
    expect(svg).toContain(`fill="${colours.frame.hex}"`)
    expect(svg).toContain(`fill="${colours.tiles.hex}"`)
    expect(svg).not.toContain('oklch(')
  })

  it('runs the ground from top to bottom', () => {
    const svg = brandIconSvg({ appearance: 'default', shape: 'squircle' })

    expect(svg.indexOf(BRAND_PALETTE.default.groundTop.hex)).toBeLessThan(
      svg.indexOf(BRAND_PALETTE.default.groundBottom.hex)
    )
  })
})

describe('the mark on it', () => {
  /** How far the mark is moved in from the icon's edge, across and down. */
  const offset = (svg: string): number[] =>
    (/<g transform="translate\(([\d.]+) ([\d.]+)\)/.exec(svg) ?? []).slice(1).map(Number)

  it('is centred at 72 % of the icon unless told otherwise', () => {
    expect(offset(brandIconSvg({ appearance: 'default', shape: 'squircle' }))).toEqual([143.36, 143.36])
  })

  it('is centred at the scale asked for', () => {
    expect(offset(brandIconSvg({ appearance: 'default', shape: 'squircle', markScale: 0.8 }))).toEqual([102.4, 102.4])
  })

  it('is the full mark at 256 samples unless told otherwise', () => {
    const paths = markPaths('full', { samples: 256 })
    const svg = brandIconSvg({ appearance: 'default', shape: 'squircle' })

    expect(svg).toContain(`fill-rule="evenodd" d="${paths.frame}"`)
    expect(svg).toContain(`d="${paths.tiles}"`)
  })

  it('is the variant and the sampling asked for', () => {
    const svg = brandIconSvg({ appearance: 'default', shape: 'squircle', variant: 'small', samples: 64 })

    expect(svg).toContain(`d="${markPaths('small', { samples: 64 }).frame}"`)
  })
})
