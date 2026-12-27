import { expect, type Locator, type Page, test } from '@playwright/test'

/**
 * A form in a sheet or a dialog, with the on-screen keyboard up.
 *
 * Playwright has no such keyboard. An iPhone's shrinks `visualViewport` and leaves the page and its `dvh` as they were, so
 * that is what is done here, by hand. It proves that the surface fits what is left and that its body scrolls there. It
 * does not prove what Safari does by itself: how it pans the page to a field, where its own bars float, and which field
 * its arrows go to. Those are checked in Safari on an iPhone and an iPad.
 */
const showKeyboard = (page: Page, height: number) =>
  page.evaluate((covered) => {
    const viewport = window.visualViewport!
    Object.defineProperty(viewport, 'height', { configurable: true, value: window.innerHeight - covered })
    viewport.dispatchEvent(new Event('resize'))
  }, height)

const hideKeyboard = (page: Page) =>
  page.evaluate(() => {
    const viewport = window.visualViewport!
    // The browser's own height is on the prototype, under the one put over it.
    Reflect.deleteProperty(viewport, 'height')
    viewport.dispatchEvent(new Event('resize'))
  })

/** A reader's pinch, after the keyboard: the part of the page on screen is smaller, and the page is not. */
const zoomIn = (page: Page, scale: number) =>
  page.evaluate((zoom) => {
    const viewport = window.visualViewport!
    const seen = { width: viewport.width / zoom, height: viewport.height / zoom, scale: zoom }
    for (const [name, value] of Object.entries(seen)) {
      Object.defineProperty(viewport, name, { configurable: true, value })
    }
    viewport.dispatchEvent(new Event('resize'))
  }, scale)

/** Where it stands, to the pixel, once nothing moves it and two looks a tenth of a second apart agree. */
async function restingBox(element: Locator) {
  const look = () =>
    element.evaluate(async (node) => {
      // A busy machine can go a tenth of a second without a frame, and what is about to move then looks at rest.
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      const surface = node.closest('[role="dialog"]') ?? node
      const rect = node.getBoundingClientRect()
      return {
        // By the clock: a sheet also has one that goes with its scrolling, and that one is never over.
        isMoving: surface
          .getAnimations()
          .some((animation) => animation.playState === 'running' && animation.timeline === document.timeline),
        top: Math.round(rect.top),
        bottom: Math.round(rect.bottom),
        left: Math.round(rect.left),
        right: Math.round(rect.right)
      }
    })
  let box = await look()
  await expect(async () => {
    const before = box
    // Apart at the first try too: what has just been told to move has not begun to.
    await element.page().waitForTimeout(100)
    box = await look()
    expect(box).toEqual({ ...before, isMoving: false })
  }).toPass({ intervals: [0] })
  return box
}

/** Whole, and between the top of the screen and the keyboard. */
async function expectAbove(element: Locator, line: number) {
  const box = await restingBox(element)
  expect(box.top).toBeGreaterThanOrEqual(0)
  expect(box.bottom).toBeLessThanOrEqual(line)
}

async function openForm(page: Page) {
  await page.goto('/sources?submit=true')
  await page.locator('form[data-slot="submit-form"][data-hydrated]').waitFor()
  const surface = page.getByRole('dialog', { name: 'Submit a source' })
  await expect(surface).toBeVisible()
  return surface
}

/** The title and the Close stay, each field is in sight as it takes the focus, and the last button can be reached. */
async function expectUsable(surface: Locator, line: number) {
  const title = surface.getByRole('heading', { name: 'Submit a source' })
  const close = surface.getByRole('button', { name: 'Close' })
  for (const name of ['Source URL', 'GitHub username', 'Notes']) {
    const field = surface.getByLabel(name)
    await field.focus()
    await expectAbove(field, line)
    await expectAbove(title, line)
    await expectAbove(close, line)
  }
  const send = surface.getByRole('button', { name: 'Submit' })
  await send.scrollIntoViewIfNeeded()
  await expectAbove(send, line)
  await expectAbove(title, line)
}

test.describe('on a phone', () => {
  const PHONE = { width: 402, height: 714 }
  const KEYBOARD = 303
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true })

  test('a sheet with a form fits over the keyboard, stands on it, and is as before when it goes', async ({ page }) => {
    const sheet = await openForm(page)
    const before = await restingBox(sheet)
    expect(PHONE.height - before.bottom).toBe(8)

    await sheet.getByLabel('Source URL').focus()
    await showKeyboard(page, KEYBOARD)
    const line = PHONE.height - KEYBOARD
    await expectUsable(sheet, line)
    const box = await restingBox(sheet)
    expect(box.top).toBeGreaterThanOrEqual(8)
    // Safari floats its own bars between what it calls visible and the keys, and the sheet goes on under them.
    expect(box.bottom).toBeGreaterThan(line + 100)

    await hideKeyboard(page)
    await expect.poll(() => restingBox(sheet)).toEqual(before)
  })

  test('a sheet opened by a tap keeps its body still as the keyboard comes, and its first field has the focus', async ({
    page
  }) => {
    await page.goto('/sources?q=zzzz')
    // The keyboard comes with the focus, as an iPhone's does, wherever the sheet is by then.
    await page.evaluate((covered) => {
      const viewport = window.visualViewport!
      const state = { furthest: 0 }
      Object.assign(window, { scrolled: state })
      document.addEventListener('focusin', (event) => {
        if (event.target instanceof HTMLInputElement && event.target.closest('[role="dialog"]')) {
          Object.defineProperty(viewport, 'height', { configurable: true, value: window.innerHeight - covered })
          setTimeout(() => viewport.dispatchEvent(new Event('resize')))
        }
      })
      document.addEventListener(
        'scroll',
        (event) => {
          if (event.target instanceof HTMLElement && event.target.dataset.slot === 'responsive-dialog-body') {
            state.furthest = Math.max(state.furthest, event.target.scrollTop)
          }
        },
        { capture: true }
      )
    }, KEYBOARD)

    await page.getByRole('main').getByRole('link', { name: 'Submit a source' }).tap()
    const sheet = page.getByRole('dialog', { name: 'Submit a source' })
    const field = sheet.getByLabel('Source URL')
    await expect(field).toBeFocused()
    await expect.poll(async () => (await restingBox(sheet)).top).toBe(8)
    await expectAbove(field, PHONE.height - KEYBOARD)
    await expect(sheet.getByText('Source URL')).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => (window as unknown as { scrolled: { furthest: number } }).scrolled.furthest)).toBe(
      0
    )
  })

  test('a reader who has moved the focus while the sheet rises keeps it where they put it', async ({ page }) => {
    await page.goto('/sources?q=zzzz')
    await page.evaluate(() => {
      document.addEventListener('focusin', (event) => {
        if (event.target instanceof HTMLElement && event.target.matches('[role="dialog"]')) {
          const close = event.target.querySelector<HTMLElement>('[aria-label="Close"]')
          setTimeout(() => close?.focus())
        }
      })
    })

    await page.getByRole('main').getByRole('link', { name: 'Submit a source' }).tap()
    const sheet = page.getByRole('dialog', { name: 'Submit a source' })
    await expect.poll(async () => (await restingBox(sheet)).bottom).toBe(PHONE.height - 8)
    // The focus would be moved as the sheet comes to rest, so a moment more is given to that.
    await page.waitForTimeout(300)
    await expect(sheet.getByRole('button', { name: 'Close' })).toBeFocused()
  })

  test('a sheet over the keyboard goes as far as the finger pulls it', async ({ page }) => {
    const sheet = await openForm(page)
    await sheet.getByLabel('Source URL').focus()
    await showKeyboard(page, KEYBOARD)
    await expect.poll(async () => (await restingBox(sheet)).top).toBe(8)

    // UI SDK moves it by the scroll of the viewport around it, and its spring brings it back when let go. What the sheet
    // adds of its own must stay the same on the way, or the sheet lags the finger.
    const pulled = await sheet.evaluate(async (element) => {
      const viewport = element.closest<HTMLElement>('[data-keyboard]')!
      const own = () => new DOMMatrix(getComputedStyle(element).transform).f
      const before = own()
      viewport.style.scrollSnapType = 'none'
      viewport.scrollTop -= 100
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      return { before, after: own(), progress: Number(getComputedStyle(element).getPropertyValue('--drawer-progress')) }
    })
    expect(pulled.progress).toBeLessThan(0.95)
    expect(pulled.after).toBe(pulled.before)
  })

  test('a pinch with the keyboard up leaves the sheet as tall as it stands without one', async ({ page }) => {
    const sheet = await openForm(page)
    const before = await restingBox(sheet)
    await sheet.getByLabel('Source URL').focus()
    await showKeyboard(page, KEYBOARD)
    await expect.poll(async () => (await restingBox(sheet)).top).toBe(8)

    // UI SDK no longer lifts it over the keyboard then, and a short sheet would be at the foot of the page, out of reach.
    await zoomIn(page, 1.8)
    await expect.poll(async () => Math.abs((await restingBox(sheet)).top - before.top)).toBeLessThanOrEqual(8)
  })
})

/** Two of Safari's bars, the keyboard and its own bar leave an iPhone on its side 48px, less than the sheet's head. */
test.describe('on a phone on its side', () => {
  const PHONE = { width: 874, height: 292 }
  const KEYBOARD = 244
  test.use({ viewport: PHONE, hasTouch: true, isMobile: true })

  test('the head makes way for the field, and the Close stays beside it', async ({ page }) => {
    const sheet = await openForm(page)
    const field = sheet.getByLabel('Source URL')
    const close = sheet.getByRole('button', { name: 'Close' })
    await field.focus()
    await showKeyboard(page, KEYBOARD)
    await expect.poll(async () => (await restingBox(sheet)).top).toBe(8)

    const line = PHONE.height - KEYBOARD
    const mark = await restingBox(close)
    expect((mark.top + mark.bottom) / 2).toBeLessThan(line)
    const body = await restingBox(sheet.locator('[data-slot="responsive-dialog-body"]'))
    const box = await restingBox(field)
    expect(Math.min(box.bottom, line) - Math.max(box.top, body.top)).toBeGreaterThanOrEqual(20)
    expect(box.right).toBeLessThanOrEqual(mark.left)
    // The mark for a finger goes with the head, or it would lie across the field.
    expect(await sheet.locator('[data-slot="drawer-grabber"]').evaluate((element) => element.clientHeight)).toBe(0)
  })
})

test.describe('on an iPad', () => {
  const TABLET = { width: 834, height: 1078 }
  const KEYBOARD = 420
  test.use({ viewport: TABLET, hasTouch: true, isMobile: true })

  test('a dialog with a form stands in the middle of what the keyboard leaves', async ({ page }) => {
    const dialog = await openForm(page)
    const before = await restingBox(dialog)

    await dialog.getByLabel('Source URL').focus()
    await showKeyboard(page, KEYBOARD)
    const line = TABLET.height - KEYBOARD
    await expectUsable(dialog, line)
    const box = await restingBox(dialog)
    expect(box.top).toBeGreaterThanOrEqual(16)
    expect(Math.abs((box.top + box.bottom) / 2 - line / 2)).toBeLessThanOrEqual(1)

    await hideKeyboard(page)
    expect(await restingBox(dialog)).toEqual(before)
  })
})

test.describe('on an iPad on its side', () => {
  const TABLET = { width: 1210, height: 754 }
  const KEYBOARD = 430
  test.use({ viewport: TABLET, hasTouch: true, isMobile: true })

  test('a field low in the form is still in sight when the keyboard comes after the focus', async ({ page }) => {
    const dialog = await openForm(page)
    const field = dialog.getByLabel('Notes')
    await field.focus()
    await expectAbove(field, TABLET.height)

    await showKeyboard(page, KEYBOARD)
    await expect.poll(async () => (await restingBox(dialog)).bottom).toBeLessThanOrEqual(TABLET.height - KEYBOARD)
    const body = await restingBox(dialog.locator('[data-slot="responsive-dialog-body"]'))
    const box = await restingBox(field)
    expect(box.bottom).toBeLessThanOrEqual(body.bottom)
    expect(box.top).toBeGreaterThanOrEqual(body.top)
  })

  test('a pinch with the keyboard up leaves the dialog as it stands without one', async ({ page }) => {
    const dialog = await openForm(page)
    const before = await restingBox(dialog)
    await dialog.getByLabel('Notes').focus()
    await showKeyboard(page, KEYBOARD)
    await expect.poll(async () => (await restingBox(dialog)).bottom).toBeLessThanOrEqual(TABLET.height - KEYBOARD)

    await zoomIn(page, 2)
    await expect.poll(() => restingBox(dialog)).toEqual(before)
  })
})
