/**
 * Draws the launch screens of `lib/launch-screens.ts` into `public/splash`: the mark on the page's ground.
 *
 * Eight colours each and not Takumi's sixteen million: fifty-eight screens of an iPad's size are then a quarter of a
 * megabyte in all. `__tests__/conventions/launch-screens.test.ts` fails when they are not what this draws.
 *
 * Run with `pnpm brand:build`.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { markPaths } from '@altshelf/ui/brand/mark'
import { BRAND_PALETTE } from '@altshelf/ui/brand/palette'
import { LAUNCH_SCREENS, type LaunchScreen } from '../lib/launch-screens.ts'

const folder = join(import.meta.dirname, '../public/splash')

/** The page's ground under a phone's and a tablet's chrome, as `viewport.themeColor` has it. */
const GROUND = { light: '#f5f5f7', dark: '#000000' } as const

/** In points. The icon on the Home Screen is 60, and grows into this one. */
const MARK = 96

const mark = markPaths('full', { samples: 256 })

function drawing(screen: LaunchScreen): string {
  const colours = BRAND_PALETTE[screen.scheme]
  const side = MARK * screen.scale
  const place = `translate(${(screen.width - side) / 2} ${(screen.height - side) / 2}) scale(${side / 100})`

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${screen.width}" height="${screen.height}">`,
    `<rect width="100%" height="100%" fill="${GROUND[screen.scheme]}"/><g transform="${place}">`,
    `<path fill="${colours.frame.hex}" fill-rule="evenodd" d="${mark.frame}"/>`,
    `<path fill="${colours.tiles.hex}" d="${mark.tiles}"/></g></svg>`
  ].join('')
}

/** Launch screens by the names of their files: all of them, or the ones asked for. */
export async function buildLaunchScreens(
  screens: readonly LaunchScreen[] = LAUNCH_SCREENS
): Promise<ReadonlyMap<string, Uint8Array>> {
  const files = new Map<string, Uint8Array>()
  for (const screen of screens) {
    const png = sharp(Buffer.from(drawing(screen))).png({
      palette: true,
      colours: 8,
      dither: 0,
      compressionLevel: 9,
      effort: 10
    })
    files.set(screen.href.replace('/splash/', ''), await png.toBuffer())
  }

  return files
}

if (process.argv[1] === import.meta.filename) {
  mkdirSync(folder, { recursive: true })
  let total = 0
  for (const [name, bytes] of await buildLaunchScreens()) {
    writeFileSync(join(folder, name), bytes)
    total += bytes.byteLength
  }
  console.log(`wrote ${LAUNCH_SCREENS.length} launch screens (${total} bytes)`)
}
