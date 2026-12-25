import { expect, test } from '@playwright/test'
import { DEVICE_CLASSES } from './support/device-classes.ts'

/**
 * React takes over the page the server has sent, and does not draw it anew (ADR 0051).
 *
 * It does so without a word when anything above an `Activity` changes before the page in it is hydrated. A press on the
 * old page is lost with it, and Safari on an iPhone gives no click to a tap during which a link comes into the page.
 */
declare global {
  interface Window {
    /** What the server has sent, by what it is. */
    sent: Record<string, Element | null>
  }
}

for (const name of ['phone', 'desktop'] as const) {
  const device = DEVICE_CLASSES.find((one) => one.name === name)
  if (device === undefined) {
    throw new Error(`no screen is called ${name}`)
  }

  test.describe(`on a ${name}`, () => {
    test.use({ viewport: device.viewport, hasTouch: device.hasTouch })

    for (const path of ['/', '/apps', '/games', '/sources']) {
      test(`${path} is taken over as it was sent`, async ({ page }) => {
        // As on a slow network: the page is painted well before its scripts are there.
        await page.route(/\/_next\/static\/.+\.js/, async (route) => {
          await new Promise((resolve) => {
            setTimeout(resolve, 500)
          })
          await route.continue().catch(() => undefined)
        })
        await page.goto(path, { waitUntil: 'commit' })
        await page.locator('main [data-slot="get-button"]').first().waitFor({ state: 'attached' })
        const isEarly = await page.evaluate(() => {
          const main = document.querySelector('main')
          window.sent = { main, get: main?.querySelector('[data-slot="get-button"]') ?? null }
          return Object.values(window.sent).every(
            (element) => element !== null && !Object.keys(element).some((key) => key.startsWith('__reactProps'))
          )
        })
        expect(isEarly, 'React was not there yet').toBe(true)

        await expect
          .poll(() =>
            page.evaluate(() => {
              const main = document.querySelector('main')
              return main !== null && Object.keys(main).some((key) => key.startsWith('__reactProps'))
            })
          )
          .toBe(true)
        // What follows from the device, and the layout's tab bar.
        await page.waitForTimeout(1500)

        const kept = await page.evaluate(() =>
          Object.fromEntries(Object.entries(window.sent).map(([what, element]) => [what, element?.isConnected]))
        )
        expect(kept).toEqual({ main: true, get: true })
      })
    }
  })
}
