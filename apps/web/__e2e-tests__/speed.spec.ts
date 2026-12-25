import { type APIRequestContext, expect, type Locator, type Page, test } from '@playwright/test'
import { DEVICE_CLASSES } from './support/device-classes.ts'

/**
 * What an iPhone is asked to do for a tap (ADR 0051).
 *
 * The redesign went live with a tap that showed nothing for seconds, and every test was green: none of them looked at how
 * much a page weighs, what a tap asks for or how soon it is answered. The bounds are for the seed catalogue, about 15 %
 * over what was measured on 2026-12-25. One that is passed is a question about what was added, and not a number to raise.
 */
const PHONE = DEVICE_CLASSES.find((device) => device.name === 'phone')

if (PHONE === undefined) {
  throw new Error('no screen is called phone')
}

test.use({ viewport: PHONE.viewport, hasTouch: PHONE.hasTouch, isMobile: PHONE.isMobile })
test.skip(({ browserName }) => browserName !== 'chromium', 'the bytes are the same, and only Chromium has a touch here')

/** In KB, before they are packed: a phone has to read all of it. */
const WEIGHTS = [
  { path: '/', document: 370, router: 145 },
  { path: '/apps', document: 380, router: 135 },
  { path: '/games', document: 250, router: 100 },
  { path: '/sources', document: 245, router: 105 }
]

async function weigh(request: APIRequestContext, path: string, headers: Record<string, string> = {}): Promise<number> {
  const answer = await request.get(path, { headers })
  return Math.round((await answer.body()).length / 1000)
}

for (const page of WEIGHTS) {
  test(`${page.path} is no heavier than it has to be`, async ({ request }) => {
    expect(await weigh(request, page.path), 'the document').toBeLessThan(page.document)
    expect(await weigh(request, page.path, { rsc: '1' }), 'what the router fetches').toBeLessThan(page.router)
  })
}

const tab = (page: Page, name: string) =>
  page.locator('[data-slot="tab-bar"]:visible').getByRole('link', { name, exact: true })
/** A row of a shelf, whose page has a head at the press. A card of the carousel has none. */
const APP_ROW = 'main [data-slot="lockup-column"] a[data-slot="lockup-link"]:visible'
const shown = (page: Page, name: string) => page.getByRole('heading', { level: 1, name, exact: true })

/** Every page the router asks for from here on, without what it fetches ahead by itself for a link in view. */
function asked(page: Page): string[] {
  const paths: string[] = []
  page.on('request', (request) => {
    if (request.headers()['rsc'] === '1' && request.headers()['next-router-prefetch'] === undefined) {
      paths.push(new URL(request.url()).pathname)
    }
  })
  return paths
}

test('a tab that was fetched ahead or opened before asks the network for nothing', async ({ page }) => {
  const paths = asked(page)
  await page.goto('/')
  await expect.poll(() => new Set(paths)).toEqual(new Set(['/apps', '/games', '/sources', '/search']))
  await page.waitForLoadState('networkidle')
  paths.length = 0

  for (const [name, title] of [
    ['Apps', 'Apps'],
    ['Games', 'Games'],
    ['Today', 'Today'],
    ['Apps', 'Apps']
  ] as const) {
    await tab(page, name).tap()
    await expect(shown(page, title)).toBeVisible()
  }
  expect(paths).toEqual([])
})

/** How long after the click something is in the page, in milliseconds. To be asked before the click. */
const untilShown = (page: Page, selector: string) =>
  page.evaluate(
    (wanted) =>
      new Promise<number>((resolve) => {
        document.addEventListener(
          'click',
          () => {
            const start = performance.now()
            const look = () =>
              document.querySelector(wanted) === null ? requestAnimationFrame(look) : resolve(performance.now() - start)
            requestAnimationFrame(look)
          },
          { capture: true, once: true }
        )
      }),
    selector
  )

/** The router's answers take this long from here on, as those of a page do that nobody has asked for yet. */
async function slow(page: Page, milliseconds: number): Promise<void> {
  await page.route(
    (url) => url.searchParams.has('_rsc'),
    async (route) => {
      await new Promise((resolve) => {
        setTimeout(resolve, milliseconds)
      })
      await route.continue().catch(() => undefined)
    }
  )
}

test('an app’s head is there at the press, though its page is slow, and the page takes its place', async ({ page }) => {
  await page.goto('/apps')
  await page.waitForLoadState('networkidle')
  await slow(page, 1500)
  const row = page.locator(APP_ROW).first()
  const name = await row.locator('[data-slot="lockup-name"]').innerText()
  await row.scrollIntoViewIfNeeded()
  const waited = untilShown(page, '[data-slot="coming-head"]')
  await row.tap()

  expect(await waited).toBeLessThan(100)
  await expect(shown(page, name)).toBeVisible()
  await expect(page).toHaveURL(/\/apps\/./)
  await expect(page.locator('[data-slot="coming-head"]')).toHaveCount(0)
  await expect(shown(page, name)).toBeVisible()
})

test('a tab pressed before it was fetched has its title at once, though its page is slow', async ({ page }) => {
  await slow(page, 1500)
  await page.goto('/')
  await expect(tab(page, 'Games')).toBeVisible()
  // The layout has the bar by then, and the answers are still on their way.
  await page.waitForTimeout(800)
  const waited = untilShown(page, '[data-slot="coming-head"]')
  await tab(page, 'Games').tap()

  expect(await waited).toBeLessThan(300)
  await expect(shown(page, 'Games')).toBeVisible()
  await expect(page).toHaveURL(/\/games$/)
  await expect(page.locator('[data-slot="coming-head"]')).toHaveCount(0)
})

test('ten quick taps on the tabs end at the last one, whatever is still on its way', async ({ page }) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  await slow(page, 300)
  for (const name of ['Apps', 'Games', 'Sources', 'Today', 'Games', 'Apps', 'Sources', 'Games', 'Today', 'Sources']) {
    await tab(page, name).tap()
    await page.waitForTimeout(60)
  }

  await expect(shown(page, 'Sources')).toBeVisible()
  await expect(page).toHaveURL(/\/sources$/)
  await page.waitForTimeout(1000)
  await expect(shown(page, 'Sources')).toBeVisible()
  await expect(tab(page, 'Sources')).toHaveAttribute('aria-current', 'page')
})

test('a reader who taps again and again waits no longer for it', async ({ page }) => {
  const paths = asked(page)
  await page.goto('/apps')
  await page.waitForLoadState('networkidle')
  await slow(page, 1500)
  const link = page.locator('main a[href="/news"], main a[href^="/categories/"]').filter({ visible: true }).first()
  await link.scrollIntoViewIfNeeded()
  const href = await link.getAttribute('href')
  const started = Date.now()
  for (let press = 0; press < 4; press += 1) {
    await link.tap()
    await page.waitForTimeout(300)
  }
  await expect(page).toHaveURL(new RegExp(`${href}$`))

  expect(Date.now() - started).toBeLessThan(3000)
  // One for the finger's first touch, which fetches ahead, and one for the press at most.
  expect(paths.filter((path) => path === href).length).toBeLessThan(3)
})

test('a tap while an app’s page is on its way counts, and that page does not come after it', async ({ page }) => {
  await page.goto('/apps')
  await page.waitForLoadState('networkidle')
  await slow(page, 800)
  await page.locator(APP_ROW).first().tap()
  await expect(page.locator('[data-slot="coming-head"]')).toBeVisible()
  await tab(page, 'Games').tap()

  await expect(shown(page, 'Games')).toBeVisible()
  await page.waitForTimeout(1200)
  await expect(shown(page, 'Games')).toBeVisible()
  await expect(page).toHaveURL(/\/games$/)
})

/** Scripts are late, as on a network that is slow: the page is painted and does not listen. */
async function lateScripts(page: Page): Promise<void> {
  await page.route(/\/_next\/static\/.+\.js/, async (route) => {
    await new Promise((resolve) => {
      setTimeout(resolve, 700)
    })
    await route.continue().catch(() => undefined)
  })
}

const isLive = (locator: Locator) =>
  locator.evaluate((element) => Object.keys(element).some((key) => key.startsWith('__reactProps')))

for (const [what, selector, address] of [
  ['a tab', '[data-slot="tab-bar"]:visible a[href="/games"]', /\/games$/],
  ['an app’s row', APP_ROW, /\/apps\/./]
] as const) {
  test(`a tap on ${what} before the page listens opens it, and does not load the site anew`, async ({ page }) => {
    const documents: string[] = []
    page.on('request', (request) => {
      if (request.isNavigationRequest()) {
        documents.push(request.url())
      }
    })
    await lateScripts(page)
    await page.goto('/apps', { waitUntil: 'commit' })
    const link = page.locator(selector).first()
    await link.waitFor()
    expect(await isLive(link)).toBe(false)
    await link.tap({ noWaitAfter: true })

    await expect(page).toHaveURL(address)
    expect(documents).toHaveLength(1)
  })
}

for (const path of ['/', '/apps', '/games', '/apps/com.rileytestut.Delta', '/sources/stix']) {
  test(`a tap on a Get of ${path} counts from the first paint on`, async ({ page }) => {
    await lateScripts(page)
    await page.goto(path, { waitUntil: 'commit' })
    // Not the bar's own, which comes with a scroll.
    const get = page
      .locator('main :is([data-slot="hero"] button, [data-slot="get-button"]):not([data-slot="product-bar"] *)')
      .filter({ visible: true })
      .first()
    await get.waitFor()
    expect(await isLive(get)).toBe(false)
    await get.tap({ noWaitAfter: true })

    await expect(page.getByRole('dialog')).toBeVisible()
  })
}

test('a step back from an app’s page is at the place the reader left', async ({ page }) => {
  await page.goto('/apps')
  await page.waitForLoadState('networkidle')
  const row = page.locator(APP_ROW).last()
  await row.scrollIntoViewIfNeeded()
  const left = await page.evaluate(() => window.scrollY)
  expect(left).toBeGreaterThan(300)
  await row.tap()
  await expect(page).toHaveURL(/\/apps\/./)
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)

  await page.goBack()
  await expect(shown(page, 'Apps')).toBeVisible()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(left)
})
