import { expect, type Page, test } from '@playwright/test'

/**
 * A picture that fails while the page's scripts are still on their way: Safari would draw its question mark over the
 * colour that stands there, for as long as they take. The first card of the news has a picture from another site.
 */
const PICTURE = '**/news-delta.png'
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
)

/** Holds every script file back until it is let go. The ones written into the page run, as they do on a slow line. */
async function holdScripts(page: Page): Promise<() => void> {
  const gate = Promise.withResolvers<void>()
  await page.route('**/_next/static/**/*.js*', async (route) => {
    await gate.promise
    await route.continue()
  })

  return () => {
    gate.resolve()
  }
}

const pictureOf = (page: Page) => page.locator('img[data-slot="news-card-image"][src*="news-delta"]')

test('a picture that fails before the scripts are there is hidden at once, and stays hidden once they are', async ({
  page
}) => {
  // A built site says it by number. The service worker, which these tests block, has an error of its own.
  const said: string[] = []
  page.on('pageerror', (error) => {
    if (/hydrat|React error/i.test(error.message)) {
      said.push(error.message)
    }
  })
  await page.route(PICTURE, (route) => route.abort())
  const letGo = await holdScripts(page)
  await page.goto('/news', { waitUntil: 'commit' })

  await expect(pictureOf(page)).toHaveCSS('visibility', 'hidden')
  await expect(page.locator('[data-hydrated="true"]')).toHaveCount(0)

  letGo()
  await expect(page.locator('[data-hydrated="true"]').first()).toBeAttached({ timeout: 30_000 })
  await expect(pictureOf(page)).toHaveCSS('visibility', 'hidden')
  expect(said).toEqual([])
})

test('a picture that loads is never hidden', async ({ page }) => {
  await page.route(PICTURE, (route) => route.fulfill({ contentType: 'image/png', body: PIXEL }))
  const letGo = await holdScripts(page)
  await page.goto('/news', { waitUntil: 'commit' })

  await expect.poll(() => pictureOf(page).evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1)
  await expect(pictureOf(page)).toHaveCSS('visibility', 'visible')
  letGo()
})
