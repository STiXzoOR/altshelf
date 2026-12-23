/**
 * Generates the favicon, the touch icon and the install icons from the cabinet mark (spec §8).
 *
 * All six come from `brandIconSvg` in `packages/ui/src/brand/icon.ts`, so none of them is ever drawn or edited by hand.
 * Takumi, which already renders the share images, rasterises them. `__tests__/conventions/brand-assets.test.ts` fails
 * when the committed files are not what this builds, or when one of them outgrows its budget.
 *
 * Run with `pnpm brand:build`.
 */
import { Renderer } from '@takumi-rs/core'
import { container, image } from '@takumi-rs/helpers'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { brandIconSvg } from '@altshelf/ui/brand/icon'

const root = join(import.meta.dirname, '../../..')

interface RasterAsset {
  /** From the repository's root. */
  path: string
  size: number
  format: 'png' | 'ico'
  svg: string
}

/** A tab draws the icon at 16 to 32 pixels, so it takes the heavier small mark, and more of the ground than elsewhere. */
const TAB_ICON = {
  appearance: 'default',
  shape: 'squircle',
  variant: 'small',
  markScale: 0.8,
  samples: 64
} as const

const squircle = brandIconSvg({ appearance: 'default', shape: 'squircle' })

/** Full bleed, for iOS and Android to cut. At 0.72 the mark stays inside the circle a maskable icon may be cut to. */
const square = brandIconSvg({ appearance: 'default', shape: 'square', markScale: 0.72 })

const RASTERS: readonly RasterAsset[] = [
  { path: 'apps/web/app/apple-icon.png', size: 180, format: 'png', svg: square },
  { path: 'apps/web/app/favicon.ico', size: 48, format: 'ico', svg: brandIconSvg(TAB_ICON) },
  { path: 'apps/web/public/icons/icon-192.png', size: 192, format: 'png', svg: squircle },
  { path: 'apps/web/public/icons/icon-512.png', size: 512, format: 'png', svg: squircle },
  { path: 'apps/web/public/icons/maskable-512.png', size: 512, format: 'png', svg: square }
]

/** One SVG drawn as a square image. */
export async function rasterise(
  renderer: Renderer,
  svg: string,
  size: number,
  format: RasterAsset['format'] = 'png'
): Promise<Uint8Array> {
  const box = { width: size, height: size }
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
  return renderer.render(container({ style: box, children: [image({ src, ...box })] }), { ...box, format })
}

/** Every generated file, by its path from the repository's root. */
export async function buildBrandAssets(): Promise<ReadonlyMap<string, Uint8Array>> {
  const renderer = new Renderer()
  const assets = new Map<string, Uint8Array>([
    ['apps/web/app/icon.svg', new TextEncoder().encode(brandIconSvg(TAB_ICON))]
  ])

  for (const raster of RASTERS) {
    assets.set(raster.path, await rasterise(renderer, raster.svg, raster.size, raster.format))
  }

  return assets
}

if (process.argv[1] === import.meta.filename) {
  for (const [path, bytes] of await buildBrandAssets()) {
    const target = join(root, path)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, bytes)
    console.log(`wrote ${path} (${bytes.byteLength} bytes)`)
  }
}
