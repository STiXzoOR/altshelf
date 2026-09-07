import { expect, type Page, test } from '@playwright/test'

/**
 * The reader's preferences, seen from the outside.
 *
 * Each of them fails in a way a unit test cannot see: the store is a cookie the server reads and the page is
 * re-rendered for it (ADR 0043), the appearance is a class the boot script and next-themes both write, and a
 * dismissed notice has to survive a reload or it is not a preference at all.
 */
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
})

/** Opens the sidebar's "AltShelf for <store>" menu and picks a store. */
async function chooseStore(page: Page, store: string): Promise<void> {
  await page.locator('[data-slot="store-menu-trigger"]').click()
  await page.getByRole('menuitemradio', { name: store, exact: true }).click()
}

test('choosing a store asks the server for the page again, with only what that store can install', async ({ page }) => {
  await page.goto('/sources/stix/apps')

  // By address rather than by name: the seed also lists Delta's pre-release build, whose name contains Delta.
  const clip = page.locator('a[href$="/apps/com.rileytestut.Clip"]')
  const delta = page.locator('a[href$="/apps/com.rileytestut.Delta"]')
  await expect(clip).toBeVisible()
  await expect(delta).toBeVisible()

  // Clip is PAL only and Delta is an `.ipa`, so choosing Classic must leave one of them and drop the other — drop,
  // not hide: the page is re-rendered by the server for the store (ADR 0043). The store is chosen from the
  // sidebar's lockup menu, where apps.apple.com has its platform switcher (§20.5).
  await chooseStore(page, 'Classic')

  await expect(delta).toBeVisible()
  await expect(clip).toHaveCount(0)
  const cookies = await page.context().cookies()
  expect(cookies.find((cookie) => cookie.name === 'altshelf-store')?.value).toBe('classic')
  // Nothing about the store is written into the document any more.
  await expect(page.locator('html')).not.toHaveAttribute('data-store')
})

test('the store choice survives a reload, because it is a cookie the server reads', async ({ page }) => {
  await page.goto('/sources/stix/apps')
  await chooseStore(page, 'Classic')
  await expect(page.locator('a[href$="/apps/com.rileytestut.Clip"]')).toHaveCount(0)

  await page.reload()

  // The server read the cookie, so the first paint is already the store's: the row is never briefly there.
  await expect(page.locator('a[href$="/apps/com.rileytestut.Delta"]')).toBeVisible()
  await expect(page.locator('a[href$="/apps/com.rileytestut.Clip"]')).toHaveCount(0)
  await expect(page.locator('[data-slot="store-menu-trigger"]')).toContainText('Classic')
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

test('nothing moves under a press: the App Store darkens the ground and translates nothing', async ({ page }) => {
  await page.goto('/sources/stix')

  // §20.7 removed Luma's `active:translate-y-px` from the button base: a press changes a pill's ground and nothing
  // else, which is what apps.apple.com does.
  const button = page.getByRole('button', { name: 'Copy the feed address' })
  await button.scrollIntoViewIfNeeded()
  const box = await button.boundingBox()
  expect(box).not.toBeNull()

  await page.mouse.move((box?.x ?? 0) + (box?.width ?? 0) / 2, (box?.y ?? 0) + (box?.height ?? 0) / 2)
  await page.mouse.down()

  await expect.poll(() => button.evaluate((node) => getComputedStyle(node).translate)).toBe('none')
  await page.mouse.up()
})
