import { expect, type Page, test } from '@playwright/test'
import { DEVICE_CLASSES } from './support/device-classes'

/**
 * One page to the next (redesign §4.4): the page is there at once, and the tab bar's fill alone moves, from the press on
 * and without a view transition, which the page would wait for. Only a browser says what moves.
 *
 * Chromium alone: what is measured is the list of animations, and Playwright's WebKit is not the Safari a reader has.
 */
test.skip(({ browserName }) => browserName !== 'chromium', 'the motion is read from Chromium’s own list')

declare global {
  interface Window {
    /** Each fill that has begun to slide, by where its tab leads, and `page` for a view transition. */
    seen: string[]
    /** Set by a test that wants each slide to stop where it is. */
    holds?: boolean
  }
}

const screenOf = (name: string) => {
  const found = DEVICE_CLASSES.find((device) => device.name === name)
  if (found === undefined) {
    throw new Error(`no screen is called ${name}`)
  }
  return { viewport: found.viewport, hasTouch: found.hasTouch, isMobile: found.isMobile }
}

/** Writes down every slide and every transition the page runs. */
async function watch(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.seen = []
    const slide = Element.prototype.animate
    Element.prototype.animate = function (...options) {
      const animation = slide.apply(this, options)
      if (this instanceof HTMLElement && this.dataset['slot'] === 'tab-bar-selection') {
        window.seen.push(this.closest('a')?.getAttribute('href') ?? '')
        if (window.holds === true) {
          animation.pause()
        }
      }
      return animation
    }
    const start = Document.prototype.startViewTransition
    Document.prototype.startViewTransition = function (options) {
      window.seen.push('page')
      return start.call(this, options)
    }
  })
}

const seen = (page: Page) => page.evaluate(() => window.seen)
const appRow = (page: Page) => page.getByRole('main').locator('a[href="/apps/com.rileytestut.Delta"]').first()
const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Tabs' }).getByRole('link', { name })

/** What a press in the middle of an element would reach, by its slot. */
const slotUnder = (page: Page, selector: string) =>
  page
    .locator(selector)
    .filter({ visible: true })
    .first()
    .evaluate((element) => {
      const box = element.getBoundingClientRect()
      const under = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      return under !== null && element.contains(under)
    })

for (const device of ['phone', 'tablet'] as const) {
  test.describe(`on a ${device}`, () => {
    test.use(screenOf(device))

    test('the fill slides from tab to tab, and nothing else moves', async ({ page }) => {
      await watch(page)
      await page.goto('/')
      await tab(page, 'Games').tap()
      await expect(page).toHaveURL(/\/games$/)
      await expect(tab(page, 'Games')).toHaveAttribute('aria-current', 'page')

      expect(await seen(page)).toEqual(['/games'])
    })

    test('while it moves the page is there and takes a press, and the next tab does not wait for it', async ({
      page
    }) => {
      await watch(page)
      await page.goto('/')
      await page.evaluate(() => {
        window.holds = true
      })
      await tab(page, 'Games').tap()
      // The fill is held where it is, and the page is there all the same.
      await expect(page).toHaveURL(/\/games$/)
      await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText('Games')

      expect(await slotUnder(page, 'main h1')).toBe(true)
      expect(await slotUnder(page, '[data-slot="tab-bar-search"]:visible')).toBe(true)
      await tab(page, 'Sources').tap()
      await expect(page).toHaveURL(/\/sources$/)
      await expect(page.getByRole('main').getByRole('heading', { level: 1 })).toHaveText('Sources')
    })

    test('nothing runs within one tab, and the next tab still has its move', async ({ page }) => {
      await watch(page)
      await page.goto('/apps')
      await page.getByRole('main').locator('a[href^="/apps/"]').first().tap()
      await expect(page).toHaveURL(/\/apps\/.+$/)
      await expect(page.locator('[data-slot="hero"]')).toBeVisible()
      await expect(tab(page, 'Apps')).toHaveAttribute('aria-current', 'page')
      expect(await seen(page)).toEqual([])

      await tab(page, 'Sources').tap()
      await expect(page).toHaveURL(/\/sources$/)
      expect(await seen(page)).toEqual(['/sources'])
    })

    test('a toast stays where it is while the selection moves', async ({ page }) => {
      await watch(page)
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => undefined } })
      })
      await page.goto('/sources/stix')
      const toast = page.locator('[data-slot="toast"]')
      await expect(async () => {
        await page.getByRole('main').getByRole('button', { name: 'Copy link' }).first().tap()
        await expect(toast).toBeVisible({ timeout: 2000 })
      }).toPass({ timeout: 20_000 })
      await toast.dispatchEvent('pointerenter', { pointerType: 'mouse' })
      // It comes in from above the screen: a tap that is only tried waits until it has stopped.
      await toast.tap({ trial: true })
      const rest = await toast.boundingBox()
      await page.evaluate(() => {
        window.holds = true
      })
      await tab(page, 'Games').tap()
      await expect.poll(() => seen(page)).toHaveLength(1)

      expect(await toast.boundingBox()).toEqual(rest)
      expect(await slotUnder(page, '[data-slot="toast"]')).toBe(true)
    })

    test('a page that is pushed is there at once, and so is the one before it', async ({ page }) => {
      await watch(page)
      await page.goto('/')
      await appRow(page).tap()
      await expect(page).toHaveURL(/com\.rileytestut\.Delta$/)
      await expect(page.locator('[data-slot="hero"]')).toBeVisible()
      await page.goBack()
      await expect(page).toHaveURL('/')
      await expect(appRow(page)).toBeVisible()

      expect(await seen(page)).not.toContain('page')
    })
  })
}

test.describe('on a phone', () => {
  test.use(screenOf('phone'))

  test('an app’s head is there until its page is, and the tab bar still takes a press', async ({ page }) => {
    await watch(page)
    await page.goto('/')
    let release = () => {}
    const held = new Promise<void>((resolve) => {
      release = resolve
    })
    await page.route(/\/apps\/com\.rileytestut\.Delta\?/, async (route) => {
      await held
      await route.continue()
    })
    await appRow(page).click()
    await expect(page.locator('[data-slot="coming-head"]')).toBeVisible()
    expect(await slotUnder(page, '[data-slot="tab-bar"] a[href="/games"]')).toBe(true)
    expect(await seen(page)).toEqual([])

    release()
    await expect(page).toHaveURL(/com\.rileytestut\.Delta$/)
  })

  test('a tab shows the touch within 100 ms, though its page does not come', async ({ page }) => {
    // Every way the router has to the page, and it is fetched ahead as soon as this one has settled.
    await page.route(/\/apps\?/, () => new Promise(() => {}))
    await page.goto('/')
    await expect(tab(page, 'Apps')).toBeVisible()
    await page.waitForTimeout(800)
    const shown = page.evaluate(
      () =>
        new Promise<{ sinceTouch: number; sinceHeard: number }>((resolve) => {
          document.addEventListener(
            'pointerdown',
            (event) => {
              const heard = performance.now()
              const look = () => {
                const lit = document.querySelector('[data-placement="bottom"] a[href="/apps"] svg.text-primary')
                if (lit === null) {
                  requestAnimationFrame(look)
                } else {
                  resolve({ sinceTouch: performance.now() - event.timeStamp, sinceHeard: performance.now() - heard })
                }
              }
              requestAnimationFrame(look)
            },
            { capture: true, once: true }
          )
        })
    )
    await tab(page, 'Apps').tap()

    // The page's own part. How soon a touch is heard is the machine's as well, and GitHub's Macs take their time.
    const took = await shown
    expect(took.sinceHeard).toBeLessThan(100)
    expect(took.sinceTouch).toBeLessThan(250)
    await expect(page).toHaveURL('/')
  })

  test.describe('with less motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } })

    test('the fill does not slide', async ({ page }) => {
      await watch(page)
      await page.goto('/')
      await tab(page, 'Games').tap()
      await expect(page).toHaveURL(/\/games$/)
      await expect(tab(page, 'Games')).toHaveAttribute('aria-current', 'page')

      expect(await seen(page)).toEqual([])
    })
  })
})

test('a desktop, which has no tab bar, moves nothing', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await watch(page)
  await page.goto('/')
  await appRow(page).click()
  await expect(page).toHaveURL(/com\.rileytestut\.Delta$/)
  await page.locator('[data-slot="storefront-sidebar"]').getByRole('link', { name: 'Games', exact: true }).click()
  await expect(page).toHaveURL(/\/games$/)

  expect(await seen(page)).toEqual([])
})
