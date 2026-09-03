import { expect, test } from '@playwright/test'

/**
 * The three preferences §7.3 puts in localStorage, seen from the outside.
 *
 * Each of them fails in a way a unit test cannot see: the store filter is applied by the stylesheet rather than by
 * a re-render, the appearance is a class the boot script and next-themes both write, and a dismissed notice has to
 * survive a reload or it is not a preference at all.
 */
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
})

test('the store switch hides the rows that store cannot install', async ({ page }) => {
  await page.goto('/sources/stix/apps')

  const clip = page.getByRole('link', { name: /Clip/ })
  const delta = page.getByRole('link', { name: /Delta/ })
  await expect(clip).toBeVisible()
  await expect(delta).toBeVisible()

  // Clip is PAL only and Delta is an `.ipa`, so choosing Classic must leave one of them and hide the other.
  await page.getByRole('button', { name: 'Classic', exact: true }).click()

  await expect(delta).toBeVisible()
  await expect(clip).toBeHidden()
})

test('the store choice survives a reload, because it is a preference', async ({ page }) => {
  await page.goto('/sources/stix/apps')
  await page.getByRole('button', { name: 'Classic', exact: true }).click()
  await expect(page.getByRole('link', { name: /Clip/ })).toBeHidden()

  await page.reload()

  // Applied before first paint by the boot script, so the row is never briefly visible.
  await expect(page.locator('html')).toHaveAttribute('data-store', 'classic')
  await expect(page.getByRole('link', { name: /Clip/ })).toBeHidden()
})

test('the appearance choice writes the class the tokens key off', async ({ page }) => {
  await page.goto('/sources/stix')

  await page.getByRole('button', { name: 'Dark', exact: true }).click()
  await expect(page.locator('html')).toHaveClass(/dark/)

  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
})

test('the document boots with sensitive artwork blurred, with or without the script', async ({ page }) => {
  await page.goto('/sources/stix')

  // Served as an attribute rather than added by the script, so a reader with JavaScript off still gets the blur.
  await expect(page.locator('html')).toHaveAttribute('data-nsfw', 'blur')
})
