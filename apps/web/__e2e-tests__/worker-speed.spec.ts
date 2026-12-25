import { expect, type Page, test } from '@playwright/test'
import { type StallingServer, stallingServer } from './support/stalling-server.ts'

/**
 * A tap is never slower for the service worker (redesign spec §7.4). It is there for a reader without a network, and on a
 * slow one it once gave up a tap after three seconds and had the browser load the site anew.
 *
 * In both browsers, because an iPhone has the other one. `pwa.spec.ts` has what only Chromium lets a test see.
 */
test.use({ serviceWorkers: 'allow' })

const DELTA = '/apps/com.rileytestut.Delta'

let server: StallingServer

test.beforeEach(async ({ baseURL }) => {
  server = await stallingServer(baseURL ?? '')
})
test.afterEach(async () => {
  await server.close()
})

/** A reader who has the worker and has seen the app's page, on a page that links to it. */
async function visitAgain(page: Page): Promise<void> {
  await page.goto(`${server.url}/about`)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await page.goto(server.url + DELTA)
  await expect
    .poll(() => page.evaluate(async (path) => (await caches.match(path, { ignoreVary: true })) !== undefined, DELTA))
    .toBe(true)
  await page.goto(server.url)
}

const press = (page: Page) => page.locator(`main a[href$="${DELTA}"]:visible`).first().click()
const delta = (page: Page) => page.getByRole('heading', { level: 1, name: 'Delta' })

for (const seconds of [4, 8]) {
  test(`a page that takes ${seconds} seconds comes by the router, though it is kept`, async ({ page }) => {
    await visitAgain(page)
    const documents = server.documents.length
    server.stall(DELTA)
    setTimeout(() => server.resume(), seconds * 1000)
    await press(page)

    await expect(delta(page)).toBeVisible({ timeout: 20_000 })
    expect(server.documents.slice(documents)).toEqual([])
  })
}

test('a page that never comes leaves the reader where they are, and the site is not loaded anew', async ({ page }) => {
  await visitAgain(page)
  const documents = server.documents.length
  server.stall(DELTA)
  await press(page)
  await page.waitForTimeout(6000)

  expect(server.documents.slice(documents)).toEqual([])
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
  // And another tap still leads somewhere.
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Sources' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Sources' })).toBeVisible()
  expect(server.documents.slice(documents)).toEqual([])
})
