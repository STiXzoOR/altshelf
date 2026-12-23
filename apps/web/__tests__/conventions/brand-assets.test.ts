import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildBrandAssets } from '../../scripts/brand-assets.ts'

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
  { path: 'apps/web/public/icons/maskable-512.png', limit: 60 * KB }
]

const PNG_SIZES = [
  { path: 'apps/web/app/apple-icon.png', size: 180 },
  { path: 'apps/web/public/icons/icon-192.png', size: 192 },
  { path: 'apps/web/public/icons/icon-512.png', size: 512 },
  { path: 'apps/web/public/icons/maskable-512.png', size: 512 }
]

describe('the committed icons', () => {
  it.each(PNG_SIZES)('$path is $size pixels square', ({ path, size }) => {
    const png = committed(path)

    expect(png.toString('latin1', 1, 4)).toBe('PNG')
    // The header chunk comes first in every PNG: its width is at byte 16 and its height at 20.
    expect(png.readUInt32BE(16)).toBe(size)
    expect(png.readUInt32BE(20)).toBe(size)
  })

  it('the favicon is one image, 48 pixels square', () => {
    const ico = committed('apps/web/app/favicon.ico')

    expect(ico.readUInt16LE(2), 'an icon, not a cursor').toBe(1)
    expect(ico.readUInt16LE(4), 'images in it').toBe(1)
    expect(ico.readUInt8(6)).toBe(48)
    expect(ico.readUInt8(7)).toBe(48)
  })

  it.each(BUDGETS)('$path is at most $limit bytes', ({ path, limit }) => {
    expect(committed(path).byteLength).toBeLessThanOrEqual(limit)
  })
})

describe('a fresh build', () => {
  // Bytes rather than decoded pixels: two builds in a row gave the same hashes (2026-12-23), so the encoder is stable.
  it('writes exactly what is committed', async () => {
    const assets = await buildBrandAssets()

    expect([...assets.keys()].toSorted()).toEqual(BUDGETS.map((budget) => budget.path).toSorted())
    for (const [path, bytes] of assets) {
      expect(committed(path).equals(bytes), `${path} is stale: run pnpm brand:build`).toBe(true)
    }
  })
})
