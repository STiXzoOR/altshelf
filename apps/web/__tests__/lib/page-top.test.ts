import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contrast, toSrgbParts } from '@altshelf/core/colors'
import { headerTop, PAINTED, washTop } from '@/lib/page-top'
import { blockIn, flatten, stripComments, tokenOf, tokensOf } from '../conventions/helpers/css'

/** The colour at a page's very top, worked out from the layers that paint it, because a page cannot read its own pixels. */
const root = join(import.meta.dirname, '../../../..')
const css = stripComments(readFileSync(join(root, 'packages/ui/src/styles/globals.css'), 'utf8'))
const hero = readFileSync(join(root, 'apps/web/components/storefront/hero-frame.tsx'), 'utf8')

const veils = [...blockIn(css, '@utility ambient-veil').matchAll(/--ambient-veil:\s*([^;]+);/g)].map(
  (match) => match[1] ?? ''
)

const hex = (colour: string): string =>
  `#${(toSrgbParts(colour) ?? [])
    .map((part) =>
      Math.round(part * 255)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`

/** How far apart two colours are, in the channel where they differ most, out of 255. */
const apart = (a: string, b: string): number => {
  const other = toSrgbParts(b) ?? []
  return Math.max(...(toSrgbParts(a) ?? []).map((part, index) => Math.abs(part - (other[index] ?? 0)) * 255))
}

const BROWN = '#634a00'

/** The first row of pixels of headers in the real catalogue, as Chromium painted them on 2026-12-24. */
describe('headerTop', () => {
  it('is what a header without a picture paints, with a colour of its own and with the key colour', () => {
    expect(apart(headerTop({ hasArt: false, colours: [] }), '#004143')).toBeLessThanOrEqual(2)
    expect(apart(headerTop({ tint: BROWN, hasArt: false, colours: [BROWN, BROWN] }), '#502c00')).toBeLessThanOrEqual(2)
  })

  it('is near what a header paints whose icon is its publisher’s colour', () => {
    expect(apart(headerTop({ tint: '#005a2c', hasArt: true, colours: [] }), '#003b04')).toBeLessThanOrEqual(8)
    expect(apart(headerTop({ tint: BROWN, hasArt: true, colours: [BROWN] }), '#462200')).toBeLessThanOrEqual(4)
  })

  it('is a dark grey where only the icon knows the colour, and never the key colour, which would be a wrong one', () => {
    const [red, green, blue] = toSrgbParts(headerTop({ hasArt: true, colours: [] })) ?? []

    expect(Math.max(red!, green!, blue!) - Math.min(red!, green!, blue!)).toBeLessThan(0.01)
    expect(red).toBeLessThan(0.3)
  })
})

describe('a header’s edge', () => {
  it('carries a white glyph at AA in any colour, as the header under it does', () => {
    for (let hue = 0; hue < 360; hue += 15) {
      for (const lightness of [0.3, 0.55, 0.85]) {
        const top = headerTop({ tint: `oklch(${lightness} 0.25 ${hue})`, hasArt: true, colours: [] })
        expect(contrast(top, 'oklch(1 0 0)'), top).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})

describe('washTop', () => {
  /** What Chromium painted on 2026-12-24 with these rules, over a picture that is one middle grey. */
  it.each([
    { name: 'lit by its picture', tint: '#00575a', light: '#97bec0', dark: '#00383a' },
    { name: 'the key colour under its picture', tint: undefined, light: '#9fc1c4', dark: '#0b3d3f' }
  ])('is what a wash paints: $name', (wash) => {
    const top = washTop({ tint: wash.tint, hasArt: true })

    expect(apart(top.light, wash.light), top.light).toBeLessThanOrEqual(4)
    expect(apart(top.dark, wash.dark), top.dark).toBeLessThanOrEqual(4)
  })

  it('is the key colour’s where the publisher chose none', () => {
    const wash = washTop({ hasArt: false })
    for (const scheme of ['light', 'dark'] as const) {
      const veil = veils[scheme === 'light' ? 0 : 1] ?? ''
      const [red, green, blue] = /rgb\((\d+), (\d+), (\d+)\)/
        .exec(flatten(veil, hex(tokenOf(tokensOf(css, scheme), '--tint'))))
        ?.slice(1)
        .map((part) => Number(part) / 255) ?? [0, 0, 0]
      const parts = toSrgbParts(wash[scheme]) ?? []
      for (const [index, part] of [red, green, blue].entries()) {
        expect(parts[index], scheme).toBeCloseTo(part ?? 0, 1.9)
      }
    }
  })
})

/** Each number is painted by a class or a rule somewhere else, so one that moves there has to move here. */
describe('the layers', () => {
  const percent = (pattern: RegExp): number => Number(pattern.exec(hero)?.[1]) / 100
  const rule = (name: string, pattern: RegExp): number => Number(pattern.exec(blockIn(css, `@utility ${name}`))?.[1])

  it('of a header are the ones the header has', () => {
    expect(PAINTED.header).toEqual({
      corners: percent(/opacity-(\d+)/),
      veil: percent(/bg-black\/(\d+)/),
      shade: percent(/from-black\/(\d+)/),
      saturation: {
        tinted: percent(/hasTint \? 'saturate-(\d+)'/),
        plain: percent(/: 'saturate-(\d+)'/)
      }
    })
  })

  it('of a wash are the ones the stylesheet has', () => {
    expect(PAINTED.wash).toEqual({
      art: rule('ambient-art', /opacity: ([\d.]+)/),
      glow: rule('ambient-glow', /opacity: ([\d.]+)/),
      contrast: rule('ambient-glow', /contrast\(([\d.]+)\)/),
      brightness: rule('ambient-glow', /brightness\(([\d.]+)\)/)
    })
    expect(
      [PAINTED.veil.light, PAINTED.veil.dark].map((veil) => veil.colour.replace(')', ` / ${veil.alpha})`))
    ).toEqual(veils)
  })

  it('stand on the stylesheet’s key colour, which is one in both schemes', () => {
    for (const scheme of ['light', 'dark'] as const) {
      expect(tokenOf(tokensOf(css, scheme), '--tint')).toBe(PAINTED.key)
    }
  })
})
