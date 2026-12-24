import { expect, type Page, test } from '@playwright/test'

/**
 * Add to Home Screen (redesign §7.4), as an iPhone's Safari has it: the steps in words, offered once and never on a first
 * visit.
 */
test.use({
  viewport: { width: 393, height: 852 },
  hasTouch: true,
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 Mobile/15E148 Safari/604.1'
})

const sheet = (page: Page) => page.getByRole('dialog', { name: 'Put AltShelf on your Home Screen' })

/** The offer's own wait begins with the row, however long a busy machine takes to bring it. */
const rowIsThere = async (page: Page) => await expect(page.locator('[data-slot="install-row"]')).toHaveCount(1)

/** A visit to Today a day ago. */
const beenHere = async (page: Page) =>
  await page.addInitScript(() => {
    if (localStorage.getItem('install-visits') === null) {
      localStorage.setItem('install-visits', `1 ${Date.now() - 86_400_000}`)
    }
  })

test('the second visit to Today is offered the steps, once', async ({ page }) => {
  await beenHere(page)
  await page.goto('/')

  await expect(sheet(page)).toBeVisible({ timeout: 15_000 })
  await expect(sheet(page).getByRole('listitem')).toHaveText([
    'Tap Share. It may be in the menu beside the address.',
    'Tap View More, or scroll down',
    'Choose Add to Home Screen',
    'Leave Open as Web App on, then tap Add'
  ])
  await sheet(page).getByRole('button', { name: 'Not now' }).click()
  await expect(sheet(page)).toHaveCount(0)

  await page.reload()
  await rowIsThere(page)
  await page.waitForTimeout(7000)
  await expect(sheet(page)).toHaveCount(0)
})

test('a first visit is offered nothing, and has a row that opens the steps', async ({ page }) => {
  await page.goto('/')
  await rowIsThere(page)
  await page.waitForTimeout(7000)
  await expect(sheet(page)).toHaveCount(0)

  await page.getByRole('button', { name: 'Add AltShelf to your Home Screen' }).click()
  await expect(sheet(page)).toBeVisible()
})

test('the offer gives way to a sheet that is open', async ({ page }) => {
  await beenHere(page)
  await page.goto('/')
  await page.locator('[data-slot="store-picker-button"]:visible').click()
  await expect(page.getByRole('dialog', { name: 'Get opens' })).toBeVisible()
  await rowIsThere(page)
  await page.waitForTimeout(7000)

  await expect(sheet(page)).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(1)
})
