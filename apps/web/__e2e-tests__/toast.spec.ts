import { expect, type Page, test } from '@playwright/test'

/** The toasts, where they stand on a phone's product page: its top has the way back and Get on it. */
test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

const toastTop = (page: Page) =>
  page.locator('[data-slot="toast"]').evaluate((toast) => Math.round(toast.getBoundingClientRect().top))

const scrollTo = (page: Page, top: number) =>
  page.evaluate((to) => window.scrollTo({ top: to, behavior: 'instant' }), top)

/** Copies the source's address, which says so, and keeps the toast for as long as the test looks. */
async function copyLink(page: Page): Promise<void> {
  // A clipboard that says yes, on any browser.
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => undefined } })
  })
  await page.goto('/sources/stix')
  await page.getByRole('main').getByRole('button', { name: 'Copy link' }).first().tap()
  await expect(page.locator('[data-slot="toast"]')).toBeVisible()
  // A finger on it, which keeps it for as long as the test looks.
  await page.locator('[data-slot="toast"]').dispatchEvent('pointerenter', { pointerType: 'mouse' })
}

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
  await copyLink(page)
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

const isInTopLayer = (page: Page) =>
  page.locator('[data-slot="toast-region"]').evaluate((region) => region.matches(':popover-open'))

/** What is painted uppermost where the toast is. */
const isUppermost = (page: Page) =>
  page.locator('[data-slot="toast"]').evaluate((toast) => {
    const box = toast.getBoundingClientRect()
    return toast.contains(document.elementFromPoint(box.left + 24, box.top + box.height / 2))
  })

/** Safari paints the page flat behind its bars while any popover is open, and the toasts' region need not be one. */
test('a toast is a plain part of the page, and goes over a sheet for as long as one is open', async ({ page }) => {
  await copyLink(page)
  await expect.poll(() => isUppermost(page)).toBe(true)
  expect(await isInTopLayer(page)).toBe(false)
  const words = await page.locator('[data-slot="toast-title"]').innerText()
  // It is read out once, a moment after it shows. What is watched for from here on is a second time.
  await expect(page.locator('[aria-live="polite"][data-ui-sdk-announcer]')).toHaveText(words)
  await page.evaluate(() => {
    const seen = window as unknown as { read: string[] }
    seen.read = []
    const live = document.querySelector('[aria-live="polite"][data-ui-sdk-announcer]')
    new MutationObserver(() => seen.read.push(live?.textContent ?? '')).observe(live!, {
      childList: true,
      characterData: true,
      subtree: true
    })
    document.querySelector('[data-slot="toast"]')?.setAttribute('data-first', '')
  })

  await page.getByRole('main').getByRole('button', { name: /^Get/ }).first().tap()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect.poll(() => isInTopLayer(page)).toBe(true)
  await expect.poll(() => isUppermost(page)).toBe(true)
  // The sheet has the focus, and the toast is the one that was there.
  expect(await page.evaluate(() => document.activeElement?.closest('[role="dialog"]') !== null)).toBe(true)
  await expect(page.locator('[data-slot="toast"][data-first]')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect.poll(() => isInTopLayer(page)).toBe(false)
  await expect(page.locator('[data-slot="toast"][data-first]')).toBeVisible()
  await expect.poll(() => isUppermost(page)).toBe(true)
  expect((await page.evaluate(() => (window as unknown as { read: string[] }).read)).join()).not.toContain(words)
})

test('F6 goes to a toast on the page', async ({ page }) => {
  await copyLink(page)
  expect(await isInTopLayer(page)).toBe(false)
  await page.keyboard.press('F6')

  expect(await page.evaluate(() => document.activeElement?.closest('[data-slot="toast"]') !== null)).toBe(true)
})
