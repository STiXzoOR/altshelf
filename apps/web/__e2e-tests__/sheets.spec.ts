import { expect, test } from '@playwright/test'

/**
 * The dialogs, at both sizes.
 *
 * A responsive dialog is two different primitives — a drawer below `md` and a dialog above it — so a sheet that
 * opens on a desktop says nothing about whether it opens on a phone. Escape is the assertion that matters: it is
 * the one a wrong `pointer: coarse` answer silently breaks.
 */
const DESKTOP = { width: 1280, height: 900 }
const PHONE = { width: 375, height: 800 }

test('the install sheet opens and closes on a desktop', async ({ page }) => {
  await page.setViewportSize(DESKTOP)
  await page.goto('/sources/stix')

  await page.getByRole('button', { name: 'Add this source' }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toBeVisible()
  await expect(sheet.getByText('Open in AltStore PAL')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
})

test('the install sheet opens and closes on a phone', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto('/sources/stix')

  await page.getByRole('button', { name: 'Add this source' }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toBeVisible()
  // 24, the App Store's largest radius: the theme's `rounded-4xl` is the pill and gave the sheet corners half its
  // height (2026-09-07).
  expect(await sheet.evaluate((element) => getComputedStyle(element).borderTopLeftRadius)).toBe('24px')

  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
})

test('the menu drawer is how a phone reaches the preferences, as the website’s sidebar is', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto('/sources/stix')

  await page.getByRole('button', { name: 'Menu' }).click()
  const drawer = page.getByRole('dialog', { name: 'Menu' })
  await expect(drawer).toBeVisible()
  await expect(drawer.getByRole('button', { name: 'Dark', exact: true })).toBeVisible()
  await expect(drawer.getByRole('searchbox', { name: 'Search apps' })).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
})
