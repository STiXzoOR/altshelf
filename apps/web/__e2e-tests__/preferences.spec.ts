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

  // By address rather than by name: the seed also lists Delta's pre-release build, whose name contains Delta.
  const clip = page.locator('a[href$="/apps/com.rileytestut.Clip"]')
  const delta = page.locator('a[href$="/apps/com.rileytestut.Delta"]')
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
  await expect(page.locator('a[href$="/apps/com.rileytestut.Clip"]')).toBeHidden()

  await page.reload()

  // Applied before first paint by the boot script, so the row is never briefly visible.
  await expect(page.locator('html')).toHaveAttribute('data-store', 'classic')
  await expect(page.locator('a[href$="/apps/com.rileytestut.Clip"]')).toBeHidden()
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

/**
 * The primitives are actually styled.
 *
 * This exists because they were not, and nothing noticed. Tailwind detects content by walking up from the
 * stylesheet and skips `node_modules`, which is how the application reaches `@altshelf/ui`, so every class that
 * appeared only in a primitive was absent from the build. jsdom applies no CSS, the structural assertions passed
 * either way, and Storybook's build is rooted inside the package — so the one place it was visible was the site.
 *
 * Asserting computed style rather than class names is the point: a class that is on the element but generates no
 * rule is exactly the failure being guarded against.
 */
test('a button carries the styles the preset gives it', async ({ page }) => {
  await page.goto('/sources/stix')

  const button = page.getByRole('button', { name: 'Add this source' })
  const style = await button.evaluate((node) => {
    const computed = getComputedStyle(node)
    // Read both spellings: WebKit still reports these only under its own prefix, and the unprefixed lookup comes
    // back undefined there rather than failing — which reads as "the style is missing" when it is present.
    const property = (name: string) => computed.getPropertyValue(name) || computed.getPropertyValue(`-webkit-${name}`)
    return {
      radius: computed.borderRadius,
      select: property('user-select'),
      clip: property('background-clip'),
      background: computed.backgroundColor
    }
  })

  // Luma's base: a 26px round on a control 36px tall, which is why the registry's own button is the Get pill.
  expect(Number.parseFloat(style.radius)).toBeGreaterThan(20)
  expect(style.select).toBe('none')
  expect(style.clip).toBe('padding-box')
  expect(style.background).not.toBe('rgba(0, 0, 0, 0)')
})

test('a button moves under the press, as the preset says it should', async ({ page }) => {
  await page.goto('/sources/stix')

  // The copy control rather than the sheet trigger: `not-aria-[haspopup]` excludes dialog triggers on purpose,
  // so a trigger that does not move is the preset working rather than the preset missing.
  const button = page.getByRole('button', { name: 'Copy the feed address' })
  // Below the fold since the hero grew its ribbon row: a press at coordinates outside the viewport presses nothing.
  await button.scrollIntoViewIfNeeded()
  const box = await button.boundingBox()
  expect(box).not.toBeNull()

  // The centre, not a corner: the control is a full pill, and four pixels in from its top-left corner is outside
  // the rounded shape, where WebKit presses the parent instead.
  await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + (box?.height ?? 0) / 2)
  await page.mouse.down()

  // `active:not-aria-[haspopup]:translate-y-px` compiles to Tailwind 4's `translate` property rather than to
  // `transform`, which is worth knowing: reading the wrong one reports `none` on a button that is moving.
  await expect.poll(() => button.evaluate((node) => getComputedStyle(node).translate)).not.toBe('none')

  await page.mouse.up()
})
