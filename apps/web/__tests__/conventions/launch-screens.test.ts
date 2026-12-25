import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { LAUNCH_SCREENS } from '@/lib/launch-screens'
import { buildLaunchScreens } from '../../scripts/launch-screens.ts'

/**
 * What an iPhone or an iPad shows while the installed app starts. They are generated (`pnpm brand:build`) and committed,
 * so a changed mark and a file nobody made both go wrong in silence.
 */
const folder = join(import.meta.dirname, '../../public/splash')
const KB = 1024

/** One of each density and way up, in both schemes. One script draws them all, and all of them take a minute. */
const SAMPLE = LAUNCH_SCREENS.filter((screen) => /375x(?:667|812)-|744x1133-landscape/.test(screen.href))

const nameOf = (href: string): string => href.replace('/splash/', '')

describe('the launch screens', () => {
  it('are one for each screen, each way up an iPad is held, and each scheme', () => {
    expect(LAUNCH_SCREENS).toHaveLength(58)
    expect(new Set(LAUNCH_SCREENS.map((screen) => screen.media)).size).toBe(LAUNCH_SCREENS.length)
  })

  it('are asked for by the exact screen, without which iOS shows a white one', () => {
    expect(LAUNCH_SCREENS).toContainEqual({
      href: '/splash/390x844-dark.png',
      media:
        '(device-width: 390px) and (device-height: 844px) and (-webkit-device-pixel-ratio: 3) and (orientation: portrait) and (prefers-color-scheme: dark)',
      width: 1170,
      height: 2532,
      scale: 3,
      scheme: 'dark'
    })
    // An iPad on its side still gives the width it has upright.
    expect(LAUNCH_SCREENS).toContainEqual(
      expect.objectContaining({
        href: '/splash/1024x1366-landscape-light.png',
        media:
          '(device-width: 1024px) and (device-height: 1366px) and (-webkit-device-pixel-ratio: 2) and (orientation: landscape) and (prefers-color-scheme: light)',
        width: 2732,
        height: 2048
      })
    )
  })

  it('are the files there are, and no others', () => {
    const names = LAUNCH_SCREENS.map((screen) => nameOf(screen.href))

    expect(readdirSync(folder).toSorted()).toEqual(names.toSorted())
  })

  it('weigh less than 400 KB together', () => {
    const total = readdirSync(folder).reduce((sum, file) => sum + statSync(join(folder, file)).size, 0)

    expect(total).toBeLessThanOrEqual(400 * KB)
  })

  it('have the size of their screen', async () => {
    for (const screen of LAUNCH_SCREENS) {
      const size = await sharp(join(folder, nameOf(screen.href))).metadata()

      expect([size.width, size.height], screen.href).toEqual([screen.width, screen.height])
    }
  })

  it('have the page’s ground, and the mark as it is now', async () => {
    const built = await buildLaunchScreens(SAMPLE)

    expect(SAMPLE).toHaveLength(6)
    for (const screen of SAMPLE) {
      const name = nameOf(screen.href)
      const file = readFileSync(join(folder, name))
      const side = 120 * screen.scale
      const middle = {
        left: Math.round((screen.width - side) / 2),
        top: Math.round((screen.height - side) / 2),
        width: side,
        height: side
      }
      const pixels = (from: Uint8Array) => sharp(from).extract(middle).removeAlpha().raw().toBuffer()
      const before = await pixels(file)
      const after = await pixels(built.get(name) ?? file)

      expect([...before.subarray(0, 3)], name).toEqual(screen.scheme === 'dark' ? [0, 0, 0] : [245, 245, 247])
      // Another processor may round an edge differently.
      const drift = before.reduce((most, value, index) => Math.max(most, Math.abs(value - (after[index] ?? 0))), 0)
      expect(drift, `${name} is stale: run pnpm brand:build`).toBeLessThanOrEqual(16)
    }
  }, 60_000)
})
