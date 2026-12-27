import { expect, type Locator, test } from '@playwright/test'

/**
 * The dialogs, at both sizes.
 *
 * A responsive dialog presents in two ways — a drawer on a phone and a dialog on anything else — so a sheet that
 * opens on a desktop says nothing about whether it opens on a phone. Escape is the assertion that matters: it is
 * the one a wrong `pointer: coarse` answer silently breaks.
 */
const DESKTOP = { width: 1280, height: 900 }
const PHONE = { width: 375, height: 800 }

/** A tenth of a second does not move it. */
const atRest = (sheet: Locator) =>
  expect
    .poll(() =>
      sheet.evaluate(async (element) => {
        const before = element.getBoundingClientRect().top
        await new Promise((resolve) => setTimeout(resolve, 100))
        return element.getBoundingClientRect().top - before
      })
    )
    .toBe(0)

test('on a desktop Get is a code to scan, beside its button', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')

  const get = page.getByRole('main').getByRole('button', { name: 'Get Delta', exact: true }).first()
  await get.click()
  const popover = page.getByRole('dialog', { name: 'Get Delta on your iPhone' })
  await expect(popover).toBeVisible()
  await expect(popover.getByText('Scan with your iPhone camera')).toBeVisible()
  // Drawn by the server, and drawn: a refusal is an answer as well.
  await expect
    .poll(() => popover.locator('[data-slot="get-code"]').evaluate((image) => (image as HTMLImageElement).naturalWidth))
    .toBeGreaterThan(0)
  // No store to choose: none of them is on this computer.
  await expect(popover.getByRole('radio')).toHaveCount(0)

  await page.keyboard.press('Escape')
  await expect(popover).toBeHidden()
  await expect(get).toBeFocused()
})

test('Add opens and closes on a phone', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto('/sources/stix')

  await page.getByRole('button', { name: 'Add STiX Apps' }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toBeVisible()
  // An iPhone's sheet: 38 at every corner, and 8 of the page around it.
  expect(await sheet.evaluate((element) => getComputedStyle(element).borderTopLeftRadius)).toBe('38px')
  await expect
    .poll(() =>
      sheet.evaluate((element) => {
        const box = element.getBoundingClientRect()
        // Beside a scrollbar where it takes its own room, as on Linux. A phone's does not.
        const width = document.documentElement.clientWidth
        return [box.left, width - box.right, window.innerHeight - box.bottom].map(Math.round)
      })
    )
    .toEqual([8, 8, 8])

  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
})

test.describe('on a phone with touch', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('Get on a row of Today asks which store installs it, and closes', async ({ page }) => {
    await page.goto('/')
    const get = page.getByRole('main').getByRole('button', { name: 'Get Delta', exact: true }).first()
    await get.tap()
    const sheet = page.getByRole('dialog', { name: 'Get Delta' })
    await expect(sheet).toBeVisible()
    await expect(sheet.getByRole('radio')).toHaveCount(4)
    // One flow for the page, and the row under it did not take the reader to the app.
    await expect(page.getByRole('dialog')).toHaveCount(1)
    await expect(page).toHaveURL(/\/$/)

    await sheet.getByRole('button', { name: 'Close' }).tap()
    await expect(sheet).toBeHidden()
  })

  test('a sheet under another keeps its contents, dimmed and a step back', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('main').getByRole('button', { name: 'Store: Every store' }).tap()
    const picker = page.getByRole('dialog', { name: 'Get opens' })
    await picker.getByRole('button', { name: 'Settings' }).tap()
    const settings = page.getByRole('dialog', { name: 'Settings' })
    await expect(settings).toBeVisible()

    // The first is out of the accessibility tree now, so it is found by its place and not by its role.
    const under = page.locator('[data-slot="drawer-popup"][data-nested-open]')
    await expect(under).toHaveCount(1)
    expect(await under.locator('[data-slot="drawer-content"]').evaluate((body) => getComputedStyle(body).opacity)).toBe(
      '1'
    )
    // The layer that dims it. Safari takes no opacity from UI SDK's own count, which only a browser can tell.
    const dimming = (sheet: Locator) => sheet.evaluate((popup) => Number(getComputedStyle(popup, '::after').opacity))
    await expect.poll(() => dimming(under)).toBeGreaterThan(0.9)

    await settings.getByRole('button', { name: 'Close' }).tap()
    await expect(settings).toBeHidden()
    await expect(picker).toBeVisible()
    await expect.poll(() => dimming(page.locator('[data-slot="drawer-popup"]'))).toBe(0)
    await picker.getByRole('button', { name: 'Close' }).tap()
    await expect(picker).toBeHidden()
  })

  test('the settings sheet is how a phone reaches the preferences', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('main').getByRole('button', { name: 'Store: Every store' }).tap()
    await page.getByRole('dialog', { name: 'Get opens' }).getByRole('button', { name: 'Settings' }).tap()

    const sheet = page.getByRole('dialog', { name: 'Settings' })
    await expect(sheet).toBeVisible()
    await expect(sheet.getByRole('heading', { name: 'Appearance' })).toBeVisible()
    // The controls bleed past the body for their shadows, and the sheet must not scroll sideways for it.
    expect(
      await sheet
        .locator('[data-slot="responsive-dialog-body"]')
        .evaluate((body) => body.scrollWidth - body.clientWidth)
    ).toBeLessThanOrEqual(0)

    await sheet.getByRole('button', { name: 'Dark', exact: true }).tap()
    await expect(page.locator('html')).toHaveClass(/dark/)
  })
})

/**
 * An iPad, where both are dialogs in the middle of the screen and Settings is the shorter. The picker showed past its top
 * and its foot, undimmed.
 */
test.describe('on an iPad', () => {
  test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true, isMobile: true })

  test('Get opens beside its button, with the stores to choose from', async ({ page }) => {
    await page.goto('/apps/com.rileytestut.Delta')
    const get = page.locator('[data-slot="hero"]').getByRole('button', { name: 'Get Delta' })
    await get.tap()
    const popover = page.getByRole('dialog', { name: 'Get Delta' })
    await expect(popover.getByRole('radio')).toHaveCount(4)

    const button = await get.boundingBox()
    const box = await popover.boundingBox()
    expect(Math.abs(box!.x - button!.x)).toBeLessThan(24)
    expect(box!.width).toBeLessThan(420)
    await popover.getByRole('button', { name: 'Close' }).tap()
    await expect(popover).toBeHidden()
  })

  test('a dialog over another is the only one to be seen, and gives the focus back to it', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('main').getByRole('button', { name: 'Store: Every store' }).tap()
    const picker = page.getByRole('dialog', { name: 'Get opens' })
    const button = picker.getByRole('button', { name: 'Settings' })
    await button.tap()
    const settings = page.getByRole('dialog', { name: 'Settings' })
    await expect(settings).toBeVisible()

    // Where the picker stands out from behind it, there is nothing of the picker to touch, and one scrim over the page.
    const under = page.locator('[data-slot="dialog-content"][data-nested-open]')
    await expect(under).toHaveCount(1)
    expect(await under.evaluate((element) => getComputedStyle(element).clipPath)).toBe('inset(50%)')
    await expect(page.locator('[data-slot="dialog-overlay"]:visible')).toHaveCount(1)

    await settings.getByRole('button', { name: 'Close' }).tap()
    await expect(settings).toBeHidden()
    await expect(picker).toBeVisible()
    expect(await picker.evaluate((element) => getComputedStyle(element).clipPath)).toBe('none')
    await expect(button).toBeFocused()
  })
})

/**
 * An iPhone SE under Safari's bars, where Settings is taller than the screen.
 *
 * The sheet's height limit was once a class that no rule stood behind: the sheet grew past the top of the screen with its
 * title, and nothing in it scrolled.
 */
test.describe('on a phone shorter than its settings', () => {
  test.use({ viewport: { width: 375, height: 553 }, hasTouch: true, isMobile: true })

  test('the settings scroll to their last row and back to the first, under a title that stays', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('main').getByRole('button', { name: 'Store: Every store' }).tap()
    await page.getByRole('dialog', { name: 'Get opens' }).getByRole('button', { name: 'Settings' }).tap()
    const sheet = page.getByRole('dialog', { name: 'Settings' })
    const title = sheet.getByRole('heading', { name: 'Settings', level: 2 })
    const first = sheet.getByRole('heading', { name: 'Appearance' })
    const last = sheet.getByRole('link', { name: 'GitHub' })
    await expect.poll(() => sheet.evaluate((element) => Math.round(element.getBoundingClientRect().bottom))).toBe(545)

    const box = await sheet.boundingBox()
    expect(box!.y).toBeGreaterThanOrEqual(24)
    await expect(first).toBeInViewport({ ratio: 1 })
    await expect(last).not.toBeInViewport()

    await last.scrollIntoViewIfNeeded()
    await expect(last).toBeInViewport({ ratio: 1 })
    await expect(title).toBeInViewport({ ratio: 1 })

    await first.scrollIntoViewIfNeeded()
    await expect(first).toBeInViewport({ ratio: 1 })
    await expect(title).toBeInViewport({ ratio: 1 })
  })
})

test('the page behind a dialog keeps its place, and the focus goes back to what opened it', async ({ page }) => {
  await page.setViewportSize(DESKTOP)
  await page.goto('/sources/stix')

  const opener = page.getByRole('button', { name: 'Settings', exact: true })
  await opener.focus()
  await page.keyboard.press('Enter')
  const sheet = page.getByRole('dialog')
  await expect(sheet).toBeVisible()
  await expect.poll(() => sheet.evaluate((element) => element.contains(document.activeElement))).toBe(true)

  const before = await page.evaluate(() => window.scrollY)
  await page.mouse.move(DESKTOP.width / 2, DESKTOP.height - 20)
  await page.mouse.wheel(0, 600)
  // A wheel is handled after the call returns, so a page that would have moved is given the time to.
  await page.waitForTimeout(300)
  expect(await page.evaluate(() => window.scrollY)).toBe(before)

  await page.keyboard.press('Escape')
  await expect(sheet).toBeHidden()
  await expect(opener).toBeFocused()
})

test('a press outside a dialog closes it', async ({ page }) => {
  await page.setViewportSize(DESKTOP)
  await page.goto('/sources/stix')

  await page.getByRole('button', { name: 'Add STiX Apps' }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toBeVisible()

  await page.mouse.click(10, 10)
  await expect(sheet).toBeHidden()
})

test('a phone sheet closes when it is pulled down', async ({ page }) => {
  await page.setViewportSize(PHONE)
  await page.goto('/sources/stix')

  await page.getByRole('button', { name: 'Add STiX Apps' }).click()
  const sheet = page.getByRole('dialog')
  await expect(sheet).toBeVisible()
  // It has to be at rest before it is taken hold of: a box read on its way up is where the title no longer is.
  await expect.poll(() => sheet.evaluate((element) => Math.round(element.getBoundingClientRect().bottom))).toBe(792)
  await atRest(sheet)

  const title = await sheet.getByRole('heading').boundingBox()
  const x = title!.x + title!.width / 2
  const y = title!.y + title!.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  // More than half of its height, which is where it lets go.
  await page.mouse.move(x, y + 450, { steps: 10 })
  await page.mouse.up()

  await expect(sheet).toBeHidden()
})

/**
 * The same pull, by a finger.
 *
 * On a touch screen UI SDK moves a sheet by scrolling it, not by following the pointer, so the mouse above proves
 * nothing about a phone. Only a touch the browser itself makes will scroll, and Playwright's own touchscreen only
 * taps: a swipe goes through Chromium's DevTools protocol. WebKit has no such way in, and the touch events a page can
 * dispatch to itself scroll nothing, so Safari's half of this is checked by hand on an iPhone.
 */
test.describe('on a touch screen', () => {
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true })
  test.skip(({ browserName }) => browserName !== 'chromium', 'Playwright cannot swipe in WebKit: check on an iPhone')

  test('a phone sheet closes when a finger pulls it down (Chromium only)', async ({ page }) => {
    await page.goto('/sources/stix')
    // What UI SDK asks before it chooses. Were it not so, this would be the mouse's test over again.
    expect(await page.evaluate(() => matchMedia('(hover: none) and (pointer: coarse)').matches)).toBe(true)

    await page.getByRole('button', { name: 'Add STiX Apps' }).tap()
    const sheet = page.getByRole('dialog')
    await expect(sheet).toBeVisible()
    await expect(sheet).toHaveAttribute('data-driver', 'scroll-snap')
    await atRest(sheet)

    const title = await sheet.getByRole('heading').boundingBox()
    const x = title!.x + title!.width / 2
    const from = title!.y + title!.height / 2
    const to = PHONE.height - 10
    const steps = 10
    const session = await page.context().newCDPSession(page)
    await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: from }] })
    for (let step = 1; step <= steps; step += 1) {
      const y = from + ((to - from) * step) / steps
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] })
    }
    await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })

    await expect(sheet).toBeHidden()
  })
})
