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

  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
})

test('the settings sheet is how a phone reaches the preferences', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto('/sources/stix')

  await page.getByRole('button', { name: 'Settings' }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toBeVisible()
  await expect(sheet.getByRole('button', { name: 'Dark', exact: true })).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
})
