import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { describe, expect, it } from 'vitest'
import { INSTALL_SCREENSHOTS, SCREENS, TAKEN } from '@/lib/install-screenshots'

/** `scripts/install-screenshots.ts` takes the pictures and writes down which. What it left must be what is there. */
const folder = join(import.meta.dirname, '../../public/install')
const files = readdirSync(folder).filter((file) => file.endsWith('.jpg'))

/** The dialog is on screen while they load. */
const LIMIT = 250_000

describe('the pictures of the install dialog', () => {
  it('are all of them or none', () => {
    expect([0, INSTALL_SCREENSHOTS.length]).toContain(TAKEN.length)
  })

  it('are the ones written down', () => {
    expect(files.toSorted()).toEqual(TAKEN.map((name) => `${name}.jpg`).toSorted())
  })

  it('have the size the manifest gives, and are small enough to load while a reader looks', async () => {
    for (const shot of INSTALL_SCREENSHOTS.filter((each) => TAKEN.includes(each.name))) {
      const bytes = readFileSync(join(folder, `${shot.name}.jpg`))
      const size = await sharp(bytes).metadata()
      const screen = SCREENS[shot.screen]

      expect([size.width, size.height]).toEqual([screen.width * screen.scale, screen.height * screen.scale])
      expect(bytes.byteLength, shot.name).toBeLessThanOrEqual(LIMIT)
    }
  })

  it.each(Object.entries(SCREENS))('are of a shape Chrome shows: %s', (_name, screen) => {
    const sides = [screen.width * screen.scale, screen.height * screen.scale]

    // 320 to 3840 pixels, and the long side at most 2.3 times the short (web.dev, "Add a web app manifest").
    expect(Math.min(...sides)).toBeGreaterThanOrEqual(320)
    expect(Math.max(...sides)).toBeLessThanOrEqual(3840)
    expect(Math.max(...sides) / Math.min(...sides)).toBeLessThanOrEqual(2.3)
  })
})
