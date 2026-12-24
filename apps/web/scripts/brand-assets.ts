/**
 * Generates the favicon, the touch icon and the install icons from the cabinet mark (spec §8).
 *
 * They come from `brandIconSvg` in `packages/ui/src/brand/icon.ts`, and the shortcuts' from the icons the site shows for
 * the same places, so none of them is ever drawn or edited by hand.
 * Takumi, which already renders the share images, rasterises them. `__tests__/conventions/brand-assets.test.ts` fails
 * when the committed files are not what this builds, or when one of them outgrows its budget.
 *
 * Run with `pnpm brand:build`.
 */
import { GameController03Icon, InternetAntenna02Icon, Search01Icon } from '@hugeicons/core-free-icons'
import type { IconSvgElement } from '@hugeicons/react'
import { Renderer } from '@takumi-rs/core'
import { container, image } from '@takumi-rs/helpers'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { brandIconSvg } from '@altshelf/ui/brand/icon'
import { BRAND_PALETTE } from '@altshelf/ui/brand/palette'

const root = join(import.meta.dirname, '../../..')

interface RasterAsset {
  /** From the repository's root. */
  path: string
  size: number
  svg: string
}

interface Drawing {
  size: number
  png: Uint8Array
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

const attribute = (name: string): string => name.replaceAll(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)

/** An icon of the site's in the mark's colour on the brand's ground, for the menu of the installed app's own icon. */
function shortcutSvg(icon: IconSvgElement): string {
  const colours = BRAND_PALETTE.default
  const shapes = icon.map(([tag, attributes]) => {
    const written = Object.entries(attributes)
      .filter(([name]) => name !== 'key')
      .map(([name, value]) => `${attribute(name)}="${value}"`)
    return `<${tag} ${written.join(' ')}/>`
  })

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" color="${colours.frame.hex}" fill="none">`,
    `<circle cx="24" cy="24" r="24" fill="${colours.groundTop.hex}"/>`,
    `<g transform="translate(12 12)">${shapes.join('')}</g></svg>`
  ]
    .join('')
    .replaceAll('currentColor', colours.frame.hex)
}

const RASTERS: readonly RasterAsset[] = [
  { path: 'apps/web/app/apple-icon.png', size: 180, svg: square },
  { path: 'apps/web/public/icons/icon-192.png', size: 192, svg: squircle },
  { path: 'apps/web/public/icons/icon-512.png', size: 512, svg: squircle },
  { path: 'apps/web/public/icons/maskable-512.png', size: 512, svg: square },
  { path: 'apps/web/public/icons/shortcut-search.png', size: 192, svg: shortcutSvg(Search01Icon) },
  { path: 'apps/web/public/icons/shortcut-games.png', size: 192, svg: shortcutSvg(GameController03Icon) },
  { path: 'apps/web/public/icons/shortcut-sources.png', size: 192, svg: shortcutSvg(InternetAntenna02Icon) }
]

/** A tab's 32 pixels on a 2x screen, and the 48 of a Windows shortcut. The largest is first, because Next states its size. */
const FAVICON_SIZES = [48, 32]

/** One SVG drawn as a square PNG. */
export function rasterise(renderer: Renderer, svg: string, size: number): Promise<Uint8Array> {
  const box = { width: size, height: size }
  const src = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`
  return renderer.render(container({ style: box, children: [image({ src, ...box })] }), { ...box, format: 'png' })
}

const ICO_HEADER = 6
const ICO_ENTRY = 16

/**
 * An icon file around several PNGs: a header, an entry for each and then the PNGs themselves.
 *
 * Takumi's own `ico` format holds one drawing, and a browser shrinking 48 pixels to 32 softens every edge of the mark.
 */
function iconFile(drawings: readonly Drawing[]): Uint8Array {
  const directory = Buffer.alloc(ICO_HEADER + ICO_ENTRY * drawings.length)
  directory.writeUInt16LE(1, 2) // an icon, not a cursor
  directory.writeUInt16LE(drawings.length, 4)

  let offset = directory.length
  for (const [index, drawing] of drawings.entries()) {
    const entry = ICO_HEADER + ICO_ENTRY * index
    directory.writeUInt8(drawing.size, entry)
    directory.writeUInt8(drawing.size, entry + 1)
    directory.writeUInt16LE(1, entry + 4) // colour planes
    directory.writeUInt16LE(32, entry + 6) // bits per pixel
    directory.writeUInt32LE(drawing.png.length, entry + 8)
    directory.writeUInt32LE(offset, entry + 12)
    offset += drawing.png.length
  }

  return Buffer.concat([directory, ...drawings.map((drawing) => drawing.png)])
}

/** Every generated file, by its path from the repository's root. */
export async function buildBrandAssets(): Promise<ReadonlyMap<string, Uint8Array>> {
  const renderer = new Renderer()
  const tabIcon = brandIconSvg(TAB_ICON)
  const favicon = await Promise.all(
    FAVICON_SIZES.map(async (size) => ({ size, png: await rasterise(renderer, tabIcon, size) }))
  )
  const assets = new Map<string, Uint8Array>([
    ['apps/web/app/icon.svg', new TextEncoder().encode(tabIcon)],
    ['apps/web/app/favicon.ico', iconFile(favicon)]
  ])

  for (const raster of RASTERS) {
    assets.set(raster.path, await rasterise(renderer, raster.svg, raster.size))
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
