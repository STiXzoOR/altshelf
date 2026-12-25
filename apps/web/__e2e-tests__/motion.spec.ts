import { expect, type Page, test } from '@playwright/test'
import { DEVICE_CLASSES } from './support/device-classes'

/**
 * One page to the next (redesign §4.4): the page is there at once, and the tab bar's selection alone moves. Only a browser
 * says what a transition pictured, and whether the page under it was still the reader's.
 *
 * Chromium alone: what is measured is the list of animations, and Playwright's WebKit is not the Safari a reader has.
 */
test.skip(({ browserName }) => browserName !== 'chromium', 'the motion is read from Chromium’s own list')

declare global {
  interface Window {
    /** Each transition the page has run, as the animations it made: `pseudo-element name`. */
    seen: string[][]
    /** Set by a test that wants each transition to stop where it is. */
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

/** Writes down every transition the page runs. */
async function watch(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.seen = []
    const start = Document.prototype.startViewTransition
    Document.prototype.startViewTransition = function (options) {
      const transition = start.call(this, options)
      const note = () => {
        const made = document.documentElement.getAnimations({ subtree: true }).flatMap((animation) => {
          const pseudo = animation.effect instanceof KeyframeEffect ? animation.effect.pseudoElement : null
          if (pseudo?.startsWith('::view-transition') !== true || !(animation instanceof CSSAnimation)) {
            return []
          }
          if (window.holds === true) {
            animation.pause()
          }
          return [`${pseudo} ${animation.animationName}`]
        })
        window.seen.push(made)
      }
      void transition.ready.then(note, note)
      return transition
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
    .first()
    .evaluate((element) => {
      const box = element.getBoundingClientRect()
      const under = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      return under !== null && element.contains(under)
    })

for (const device of ['phone', 'tablet'] as const) {
  test.describe(`on a ${device}`, () => {
    test.use(screenOf(device))

    test('the selection moves from tab to tab, and nothing else is pictured', async ({ page }) => {
      await watch(page)
      await page.goto('/')
      await tab(page, 'Games').tap()
      await expect(page).toHaveURL(/\/games$/)
      await expect.poll(() => seen(page)).toHaveLength(1)

      const made = (await seen(page))[0] ?? []
      expect(made).toHaveLength(1)
      expect(made[0]).toMatch(/^::view-transition-group\(tab-selection-/)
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
      await expect.poll(() => seen(page)).toHaveLength(1)
      expect(await page.evaluate(() => document.documentElement.matches(':active-view-transition'))).toBe(true)

      expect(await slotUnder(page, 'main h1')).toBe(true)
      expect(await slotUnder(page, '[data-slot="tab-bar-search"]:visible')).toBe(true)
      // The selection is held where it is, so this arrives only if the press ends it.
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
      await expect.poll(() => seen(page)).toHaveLength(1)
      expect((await seen(page))[0]).toHaveLength(1)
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
      await page.evaluate(() => {
        window.holds = true
      })
      await tab(page, 'Games').tap()
      await expect.poll(() => seen(page)).toHaveLength(1)

      await expect(toast).toBeVisible()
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

      const made = (await seen(page)).flat()
      expect(made.filter((name) => !name.startsWith('::view-transition-group(tab-selection-'))).toEqual([])
    })
  })
}

test.describe('on a phone', () => {
  test.use(screenOf('phone'))

  test('the page stays the reader’s until the next one is there', async ({ page }) => {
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
    await page.mouse.move(195, 400)
    await page.mouse.wheel(0, 300)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200)
    expect(await seen(page)).toEqual([])

    release()
    await expect(page).toHaveURL(/com\.rileytestut\.Delta$/)
  })

  test('a tab shows the touch within 100 ms, though its page does not come', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    // Every way the router has to the page, a prefetch included.
    await page.route(/\/apps\?/, () => new Promise(() => {}))
    const shown = page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          document.addEventListener(
            'pointerdown',
            (event) => {
              const look = () => {
                const lit = document.querySelector('[data-placement="bottom"] a[href="/apps"] svg.text-primary')
                if (lit === null) {
                  requestAnimationFrame(look)
                } else {
                  resolve(performance.now() - event.timeStamp)
                }
              }
              requestAnimationFrame(look)
            },
            { capture: true, once: true }
          )
        })
    )
    await tab(page, 'Apps').tap()

    expect(await shown).toBeLessThan(100)
    await expect(
      page.locator('[data-placement="bottom"] a[href="/apps"] [data-slot="tab-bar-selection"]')
    ).toBeVisible()
    await expect(page).toHaveURL('/')
  })

  test.describe('with less motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } })

    test('the selection does not move', async ({ page }) => {
      await watch(page)
      await page.goto('/')
      await tab(page, 'Games').tap()
      await expect(page).toHaveURL(/\/games$/)
      await expect(tab(page, 'Games')).toHaveAttribute('aria-current', 'page')

      expect(await seen(page)).toEqual([])
    })
  })
})

test('a desktop, which has no tab bar, runs no transition', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await watch(page)
  await page.goto('/')
  await appRow(page).click()
  await expect(page).toHaveURL(/com\.rileytestut\.Delta$/)
  await page.locator('[data-slot="storefront-sidebar"]').getByRole('link', { name: 'Games', exact: true }).click()
  await expect(page).toHaveURL(/\/games$/)

  expect(await seen(page)).toEqual([])
})
