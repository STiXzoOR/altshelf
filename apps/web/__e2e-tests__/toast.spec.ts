import { expect, type Page, test } from '@playwright/test'

/** The toasts, where they stand on a phone's product page: its top has the way back and Get on it. */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

const toastTop = (page: Page) =>
  page.locator('[data-slot="toast"]').evaluate((toast) => Math.round(toast.getBoundingClientRect().top))

const scrollTo = (page: Page, top: number) =>
  page.evaluate((to) => window.scrollTo({ top: to, behavior: 'instant' }), top)

test('a toast stands at the top of an app page, and under the product bar once that has come', async ({ page }) => {
  // No share sheet and a clipboard that says yes, so that Share copies and says so, on any browser.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined })
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => undefined } })
  })
  await page.goto('/sources/stix')
  await page.getByRole('main').getByRole('button', { name: 'Share' }).first().tap()
  await expect(page.locator('[data-slot="toast"]')).toBeVisible()
  // A finger on it, which keeps it for as long as the test looks.
  await page.locator('[data-slot="toast"]').dispatchEvent('pointerenter', { pointerType: 'mouse' })
  const timelines = await page.evaluate(() => CSS.supports('animation-timeline: scroll()'))
  const bar = page.locator('[data-slot="product-bar"]:visible')

  if (timelines) {
    await expect.poll(() => toastTop(page)).toBe(12)
  }

  await scrollTo(page, 600)
  await expect(bar).toBeVisible()
  await expect
    .poll(
      async () => (await toastTop(page)) - (await bar.evaluate((element) => element.getBoundingClientRect().bottom))
    )
    .toBeGreaterThanOrEqual(4)

  if (timelines) {
    await scrollTo(page, 0)
    await expect.poll(() => toastTop(page)).toBe(12)
  }
})
