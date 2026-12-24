import { Renderer } from '@takumi-rs/core'
import { container, image } from '@takumi-rs/helpers'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { brandIconSvg } from '@altshelf/ui/brand/icon'
import { BRAND_PALETTE } from '@altshelf/ui/brand/palette'
import { buildBrandAssets, rasterise } from '../../scripts/brand-assets.ts'

/**
 * The icons are generated from the mark (`pnpm brand:build`) and committed, so two things can go wrong in silence: a
 * change to the mark that nobody rebuilt, and a file that grew past what a tab or a Home Screen should download.
 */
const root = join(import.meta.dirname, '../../../..')
const committed = (path: string): Buffer => readFileSync(join(root, path))

const KB = 1024

const BUDGETS = [
  { path: 'apps/web/app/icon.svg', limit: 8 * KB },
  { path: 'apps/web/app/apple-icon.png', limit: 25 * KB },
  { path: 'apps/web/app/favicon.ico', limit: 12 * KB },
  { path: 'apps/web/public/icons/icon-192.png', limit: 20 * KB },
  { path: 'apps/web/public/icons/icon-512.png', limit: 60 * KB },
  { path: 'apps/web/public/icons/maskable-512.png', limit: 60 * KB },
  { path: 'apps/web/public/icons/shortcut-games.png', limit: 12 * KB },
  { path: 'apps/web/public/icons/shortcut-search.png', limit: 12 * KB },
  { path: 'apps/web/public/icons/shortcut-sources.png', limit: 12 * KB }
]

const PNG_SIZES = [
  { path: 'apps/web/app/apple-icon.png', size: 180 },
  { path: 'apps/web/public/icons/icon-192.png', size: 192 },
  { path: 'apps/web/public/icons/icon-512.png', size: 512 },
  { path: 'apps/web/public/icons/maskable-512.png', size: 512 },
  { path: 'apps/web/public/icons/shortcut-games.png', size: 192 },
  { path: 'apps/web/public/icons/shortcut-search.png', size: 192 },
  { path: 'apps/web/public/icons/shortcut-sources.png', size: 192 }
]

/** Largest first: Next states the first one's size in the page's head. */
const FAVICON_SIZES = [48, 32]

/** The PNGs inside a generated file: the file itself, or each one an icon file's directory points at. */
function pngsIn(path: string, bytes: Uint8Array): Buffer[] {
  const file = Buffer.from(bytes)
  if (!path.endsWith('.ico')) {
    return [file]
  }
  return Array.from({ length: file.readUInt16LE(4) }, (_, index) => {
    const entry = 6 + 16 * index
    const start = file.readUInt32LE(entry + 12)
    return file.subarray(start, start + file.readUInt32LE(entry + 8))
  })
}

describe('the committed icons', () => {
  it.each(PNG_SIZES)('$path is $size pixels square', ({ path, size }) => {
    const png = committed(path)

    expect(png.toString('latin1', 1, 4)).toBe('PNG')
    // The header chunk comes first in every PNG: its width is at byte 16 and its height at 20.
    expect(png.readUInt32BE(16)).toBe(size)
    expect(png.readUInt32BE(20)).toBe(size)
  })

  it('the favicon holds a drawing at 48 pixels and one at 32', () => {
    const ico = committed('apps/web/app/favicon.ico')

    expect(ico.readUInt16LE(0), 'reserved').toBe(0)
    expect(ico.readUInt16LE(2), 'an icon, not a cursor').toBe(1)
    expect(ico.readUInt16LE(4), 'images in it').toBe(FAVICON_SIZES.length)
    for (const [index, size] of FAVICON_SIZES.entries()) {
      const entry = 6 + 16 * index
      expect([ico.readUInt8(entry), ico.readUInt8(entry + 1)]).toEqual([size, size])
    }
  })

  it('each drawing in the favicon is a PNG of the size its entry states, with an alpha channel', () => {
    const pngs = pngsIn('apps/web/app/favicon.ico', committed('apps/web/app/favicon.ico'))

    expect(pngs.map((png) => png.toString('latin1', 1, 4))).toEqual(['PNG', 'PNG'])
    expect(pngs.map((png) => png.readUInt32BE(16))).toEqual(FAVICON_SIZES)
    expect(pngs.map((png) => png.readUInt32BE(20))).toEqual(FAVICON_SIZES)
    // Colour type 6 is RGBA: the corners are clear.
    expect(pngs.map((png) => png.readUInt8(25))).toEqual([6, 6])
  })

  it.each(BUDGETS)('$path is at most $limit bytes', ({ path, limit }) => {
    expect(committed(path).byteLength).toBeLessThanOrEqual(limit)
  })
})

const renderer = new Renderer()

/** A PNG's pixels as RGBA, at the size its own header states. */
function pixelsOf(png: Buffer): Promise<Uint8Array> {
  const box = { width: png.readUInt32BE(16), height: png.readUInt32BE(20) }
  return renderer.render(container({ style: box, children: [image({ src: new Uint8Array(png), ...box })] }), {
    ...box,
    format: 'raw'
  })
}

/** The most that any channel of any pixel differs by, out of 255. Two sizes are as different as can be. */
async function difference(one: Buffer, other: Buffer): Promise<number> {
  const before = await pixelsOf(one)
  const after = await pixelsOf(other)
  if (before.length !== after.length) {
    return Number.POSITIVE_INFINITY
  }
  return before.reduce((most, value, index) => Math.max(most, Math.abs(value - (after[index] ?? 0))), 0)
}

/**
 * How far apart two builds of one icon may be.
 *
 * The files are built on whatever machine a maintainer has and checked on Linux. Rasterising is floating-point work, so
 * another processor may round an edge or a step of the gradient differently, and rebuilding would never settle it. The
 * bytes of a PNG are therefore not compared. `icon.svg` is text, is compared exactly, and is painted from the same
 * palette, so a colour nudged by less than this still fails.
 */
const TOLERANCE = 3

describe('a fresh build', () => {
  it('has the files that are committed, and no others', async () => {
    const assets = await buildBrandAssets()

    expect([...assets.keys()].toSorted()).toEqual(BUDGETS.map((budget) => budget.path).toSorted())
  })

  it('writes the SVG that is committed, to the byte', async () => {
    const assets = await buildBrandAssets()

    expect(committed('apps/web/app/icon.svg').toString()).toBe(
      new TextDecoder().decode(assets.get('apps/web/app/icon.svg'))
    )
  })

  it('draws the rasters that are committed', async () => {
    const rasters = [...(await buildBrandAssets())].filter(([path]) => !path.endsWith('.svg'))

    for (const [path, bytes] of rasters) {
      const before = pngsIn(path, committed(path))
      const after = pngsIn(path, bytes)
      expect(after, path).toHaveLength(before.length)
      for (const [index, png] of after.entries()) {
        const drift = await difference(before[index] ?? png, png)
        expect(drift, `${path} is stale: run pnpm brand:build`).toBeLessThanOrEqual(TOLERANCE)
      }
    }
  })
})

describe('the tolerance', () => {
  const path = 'apps/web/public/icons/icon-512.png'
  const icon = brandIconSvg({ appearance: 'default', shape: 'squircle' })

  it.each([
    {
      change: 'a mark one hundredth larger',
      svg: brandIconSvg({ appearance: 'default', shape: 'squircle', markScale: 0.73 }),
      size: 512
    },
    {
      change: 'the other mark',
      svg: brandIconSvg({ appearance: 'default', shape: 'squircle', variant: 'small' }),
      size: 512
    },
    { change: 'a slightly different mint', svg: icon.replace(BRAND_PALETTE.default.frame.hex, '#b0f9de'), size: 512 },
    { change: 'another size', svg: icon, size: 511 }
  ])('still refuses $change', async ({ svg, size }) => {
    const changed = Buffer.from(await rasterise(renderer, svg, size))

    expect(await difference(committed(path), changed)).toBeGreaterThan(TOLERANCE)
  })
})
