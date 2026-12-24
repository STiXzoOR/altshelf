import { expect, type Page, test } from '@playwright/test'

/** The toasts, where they stand on a phone's product page: its top has the way back and Get on it. */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

const toastTop = (page: Page) =>
  page.locator('[data-slot="toast"]').evaluate((toast) => Math.round(toast.getBoundingClientRect().top))

const scrollTo = (page: Page, top: number) =>
  page.evaluate((to) => window.scrollTo({ top: to, behavior: 'instant' }), top)

/** An open popover, empty or not, is a flat strip behind the clock and the address bar in Safari on an iPhone. */
test('the region the toasts stand in is off the screen until there is one, and what reads them out is there', async ({
  page
}) => {
  await page.goto('/sources/stix')
  const region = page.locator('[data-slot="toast-region"]')
  await expect(region).toHaveCount(1)

  expect(await region.evaluate((element) => getComputedStyle(element).display)).toBe('none')
  const live = page.locator('[aria-live="polite"][data-ui-sdk-announcer]')
  await expect(live).toHaveCount(1)
  expect(await live.evaluate((element) => element.checkVisibility())).toBe(true)
})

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

test('the product bar takes no press and no focus until the header has left', async ({ page }) => {
  await page.goto('/sources/stix')
  test.skip(
    !(await page.evaluate(() => CSS.supports('animation-timeline: scroll()'))),
    'The bar is always there where the scroll cannot bring it'
  )
  const bar = page.locator('[data-slot="product-bar"]')
  await expect(bar).toBeHidden()

  // The header's own way back lies under it.
  const taker = await bar.evaluate((element) => {
    const box = element.getBoundingClientRect()
    const under = document.elementFromPoint(box.left + 24, box.top + box.height / 2)
    return element.contains(under) ? 'the bar' : 'the page'
  })
  expect(taker).toBe('the page')
  expect(
    await bar.getByRole('link', { includeHidden: true }).evaluate((link) => {
      link.focus()
      return document.activeElement === link
    })
  ).toBe(false)

  // Half way it has faded in by half, in its own place.
  await scrollTo(page, 290)
  await expect.poll(() => bar.evaluate((element) => getComputedStyle(element).opacity)).toBe('0.5')
  const place = await bar.boundingBox()

  await scrollTo(page, 600)
  await expect.poll(() => bar.evaluate((element) => getComputedStyle(element).opacity)).toBe('1')
  expect(await bar.boundingBox()).toEqual(place)
})
