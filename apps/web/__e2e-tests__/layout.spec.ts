import { expect, type Page, test } from '@playwright/test'

/**
 * Which shell the storefront renders, at every width and in both schemes.
 *
 * `storefront.spec.ts` proves no page overflows sideways; this proves the page is the right shape once it fits.
 * The three rules below are the whole responsive contract, and every one of them fails silently: a sidebar that
 * survives to 768px is a tablet with two navigations, a menu bar that survives to 1280px is a desktop with a
 * floating pill over its footer, and a drawer on a desktop is a phone affordance nobody asked for. None of them
 * throws, none of them overflows, and a review at one width sees none of them.
 *
 * The breakpoint is `sm` (484px) for the chrome and for the modal (spec §20.1, ADR 0042): below it the phone's
 * bars, from it the sidebar, as `apps.apple.com` does. It comes from `use-mobile.ts` and the `sm:` variants in
 * `sidebar.tsx` and `menu-bar.tsx`, and is written here as a number rather than imported, because a test that reads
 * its expectation from the code under test asserts nothing.
 */
const PHONE_AND_TABLET = [320, 360, 375, 430]
const DESKTOP = [484, 768, 1024, 1280, 1920]
const SCHEMES = ['light', 'dark'] as const

const SIDEBAR = '[data-slot="storefront-sidebar"]'
const MENU_BAR = '[data-slot="menu-bar"]'
const DRAWER = '[data-slot="drawer-popup"]'
const DIALOG = '[data-slot="dialog-content"]'

/** Every route the storefront ships, so a shell that is right on one page and missing on another is caught. */
const ROUTES = [
  '/sources/stix',
  '/sources/stix/apps',
  '/sources/stix/apps/com.rileytestut.Delta',
  '/sources/stix/apps/com.rileytestut.Delta/versions',
  '/sources/stix/news'
]

async function settle(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 900 })
  // The shells are media queries read by `useMediaQuery`, so the switch happens on a client re-render rather than
  // in the stylesheet. Waiting for the frame after the resize is what stops this racing that render.
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve(null))))
}

for (const scheme of SCHEMES) {
  test(`the sidebar is the desktop navigation and only the desktop navigation in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })

    for (const route of ROUTES) {
      await settle(page, DESKTOP[0] ?? 1024)
      await page.goto(route)

      for (const width of PHONE_AND_TABLET) {
        await settle(page, width)
        await expect(page.locator(SIDEBAR), `sidebar showing at ${width}px on ${route}`).toBeHidden()
      }

      for (const width of DESKTOP) {
        await settle(page, width)
        await expect(page.locator(SIDEBAR), `sidebar missing at ${width}px on ${route}`).toBeVisible()
      }
    }
  })

  test(`the menu bar is the phone navigation and only the phone navigation in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })

    for (const route of ROUTES) {
      await settle(page, PHONE_AND_TABLET[0] ?? 320)
      await page.goto(route)

      for (const width of PHONE_AND_TABLET) {
        await settle(page, width)
        await expect(page.locator(MENU_BAR), `menu bar missing at ${width}px on ${route}`).toBeVisible()
      }

      for (const width of DESKTOP) {
        await settle(page, width)
        await expect(page.locator(MENU_BAR), `menu bar showing at ${width}px on ${route}`).toBeHidden()
      }
    }
  })

  test(`exactly one navigation is on screen at every width in ${scheme}`, async ({ page }) => {
    // The pair above can both pass while a width between them shows two navigations or none, because each only
    // ever looks at one of the elements. This is the assertion that closes the gap.
    await page.emulateMedia({ colorScheme: scheme })
    await settle(page, 320)
    await page.goto('/sources/stix')

    for (const width of [...PHONE_AND_TABLET, ...DESKTOP, 483, 485]) {
      await settle(page, width)
      const shown = await page.evaluate(
        (selectors) =>
          selectors.filter((selector) => {
            const node = document.querySelector(selector)
            return node !== null && getComputedStyle(node).display !== 'none'
          }).length,
        [SIDEBAR, MENU_BAR]
      )

      expect(shown, `${shown} navigations at ${width}px`).toBe(1)
    }
  })
}

test('a sheet is a drawer on a phone', async ({ page }) => {
  await settle(page, 375)
  await page.goto('/sources/stix')
  await page.getByRole('button', { name: 'Add this source' }).click()

  await expect(page.locator(DRAWER)).toBeVisible()
  await expect(page.locator(DIALOG)).toHaveCount(0)
})

test('a sheet is a centred dialog on a tablet, where a drawer would be wrong', async ({ page }) => {
  // 768px is an iPad in portrait, and the registry's `use-mobile` would put a phone drawer here. §8.2 records why
  // this project replaced it, so this is the test that keeps the replacement.
  await settle(page, 768)
  await page.goto('/sources/stix')
  await page.getByRole('button', { name: 'Add this source' }).click()

  await expect(page.locator(DIALOG)).toBeVisible()
  await expect(page.locator(DRAWER)).toHaveCount(0)
})

test('a sheet is a centred dialog on a desktop', async ({ page }) => {
  await settle(page, 1280)
  await page.goto('/sources/stix')
  await page.getByRole('button', { name: 'Add this source' }).click()

  await expect(page.locator(DIALOG)).toBeVisible()
  await expect(page.locator(DRAWER)).toHaveCount(0)
})

test('the reading order puts the skip link first, then the menu bar, then the content', async ({ page }) => {
  // §15's storefront-review row asks the matrix to assert reading order. On a phone the menu bar is the one
  // navigation before the page, and it must stay one element — the bar, not the drawer's rows — so a screen reader
  // meets a single button before `main` rather than the whole sidebar.
  //
  // Document order rather than a `Tab` press. WebKit does not move focus to links on Tab unless the reader has
  // turned that on in Safari's settings, so a keypress here would assert a browser preference; what the layout
  // actually promises — "first in the document, so a keyboard reader reaches it before the navigation rather than
  // through it" — is an ordering, and an ordering is the same in both engines.
  await settle(page, 375)
  await page.goto('/sources/stix')

  const order = await page.evaluate((menuBar) => {
    const focusable = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])'
    const main = document.querySelector('main')
    const bar = document.querySelector(menuBar)

    return {
      first: document.body.querySelector(focusable)?.getAttribute('data-slot') ?? null,
      barBeforeMain:
        main !== null && bar !== null && (bar.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING) > 0,
      rowsInDrawerOnly:
        document.querySelectorAll('[data-slot="storefront-sidebar"] a[href]').length === 0 ||
        getComputedStyle(document.querySelector('[data-slot="storefront-sidebar"]') as Element).display === 'none'
    }
  }, MENU_BAR)

  expect(order).toEqual({ first: 'skip-link', barBeforeMain: true, rowsInDrawerOnly: true })

  // And it stops being screen-reader-only once it has focus, or it is a link nobody can see they have reached.
  await page.locator('[data-slot="skip-link"]').focus()
  const box = await page.locator('[data-slot="skip-link"]').boundingBox()
  expect(box?.width ?? 0).toBeGreaterThan(1)
})
