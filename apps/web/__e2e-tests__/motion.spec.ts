import { expect, type Page, test } from '@playwright/test'
import { DEVICE_CLASSES } from './support/device-classes'

/**
 * One page to the next (redesign §4.4). A component test sees the names; only a browser says whether a transition ran,
 * what it moved, and whether the reader could still press something.
 *
 * Chromium alone: what is measured is the list of animations, and Playwright's WebKit is not the Safari a reader has.
 */
test.skip(({ browserName }) => browserName !== 'chromium', 'the motion is read from Chromium’s own list')

interface Seen {
  types: string[]
  /** Each animation of the transition, as `pseudo-element name`. */
  animations: string[]
}

declare global {
  interface Window {
    seen: Seen[]
  }
}

const screenOf = (name: string) => {
  const found = DEVICE_CLASSES.find((device) => device.name === name)
  if (found === undefined) {
    throw new Error(`no screen is called ${name}`)
  }
  return { viewport: found.viewport, hasTouch: found.hasTouch, isMobile: found.isMobile }
}

/** Writes down every transition the page starts. */
async function watch(page: Page): Promise<void> {
  await page.addInitScript(() => {
    window.seen = []
    const start = Document.prototype.startViewTransition
    Document.prototype.startViewTransition = function (options) {
      const transition = start.call(this, options)
      const entry: Seen = { types: [...(transition.types ?? [])], animations: [] }
      window.seen.push(entry)
      void transition.ready.then(() => {
        entry.animations = document.documentElement.getAnimations({ subtree: true }).flatMap((animation) => {
          const effect = animation.effect
          const pseudo = effect instanceof KeyframeEffect ? effect.pseudoElement : null
          return pseudo?.startsWith('::view-transition') === true && animation instanceof CSSAnimation
            ? [`${pseudo} ${animation.animationName}`]
            : []
        })
      })
      return transition
    }
  })
}

const seen = (page: Page) => page.evaluate(() => window.seen)
const appRow = (page: Page) => page.getByRole('main').locator('a[href="/apps/com.rileytestut.Delta"]').first()
const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Tabs' }).getByRole('link', { name })

for (const device of ['phone', 'tablet'] as const) {
  test.describe(`on a ${device}`, () => {
    test.use(screenOf(device))

    test('a pushed page slides in and the bars stay, and the browser’s way back has no slide', async ({ page }) => {
      await watch(page)
      await page.goto('/')
      await appRow(page).click()
      await expect(page).toHaveURL(/com\.rileytestut\.Delta$/)
      await expect.poll(async () => (await seen(page)).length).toBe(1)
      await expect.poll(async () => (await seen(page))[0]?.animations.length).toBeGreaterThan(0)

      const push = (await seen(page))[0]
      expect(push?.types).toEqual(['push'])
      // React names the page itself, afresh each time.
      expect(push?.animations.filter((name) => name.endsWith(' page-push')).length).toBeGreaterThanOrEqual(2)
      expect(
        push?.animations.filter((name) => /\((?:tab-bar|tab-search|sidebar|sidebar-toggle|product-bar)\)/.test(name))
      ).toEqual([])

      // The swipe of an iPhone moves the page itself, and arrives as this does.
      await page.goBack()
      await expect(page).toHaveURL(/\/$/)
      await expect(appRow(page)).toBeVisible()
      expect(await seen(page)).toHaveLength(1)
    })

    test('the selection moves from tab to tab, and the page is there at once', async ({ page }) => {
      await watch(page)
      await page.goto('/')
      await tab(page, 'Games').click()
      await expect(page).toHaveURL(/\/games$/)
      await expect.poll(async () => (await seen(page))[0]?.animations.length).toBeGreaterThan(0)

      const change = (await seen(page))[0]
      expect(change?.types).toEqual([])
      expect(change?.animations).toHaveLength(1)
      expect(change?.animations[0]).toMatch(/^::view-transition-group\(tab-selection\)/)
    })

    test('a press while the page slides is a press on what is there', async ({ page }) => {
      await page.goto('/')
      const games = await tab(page, 'Games').boundingBox()
      await appRow(page).click()
      await page.waitForFunction(() => document.documentElement.matches(':active-view-transition'), undefined, {
        polling: 'raf'
      })
      await page.touchscreen.tap(games!.x + games!.width / 2, games!.y + games!.height / 2)

      await expect(page).toHaveURL(/\/games$/)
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
    await expect.poll(async () => (await seen(page)).length).toBe(1)
  })

  test.describe('with less motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } })

    test('a pushed page is there at once', async ({ page }) => {
      await watch(page)
      await page.goto('/')
      await appRow(page).click()
      await expect(page).toHaveURL(/com\.rileytestut\.Delta$/)
      await expect(page.locator('[data-slot="hero"]')).toBeVisible()

      expect((await seen(page)).flatMap((change) => change.animations)).toEqual([])
    })
  })
})

test('a desktop fades from one page to the next, and moves nothing', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await watch(page)
  await page.goto('/')
  await appRow(page).click()
  await expect(page).toHaveURL(/com\.rileytestut\.Delta$/)
  await expect.poll(async () => (await seen(page))[0]?.animations.length).toBeGreaterThan(0)

  const names = (await seen(page))[0]?.animations ?? []
  expect(names.some((name) => name.endsWith('-ua-view-transition-fade-out'))).toBe(true)
  expect(names.some((name) => name.endsWith('-ua-view-transition-fade-in'))).toBe(true)
  expect(names.join()).not.toMatch(/page-push|sidebar/)
})
