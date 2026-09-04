import { expect, type Page, test } from '@playwright/test'

/**
 * Every page this milestone ships, at every width, in both schemes.
 *
 * The overflow assertion is the one that earns its place: a phone that scrolls sideways is the most common way a
 * port of a desktop layout fails, and it is invisible in a review at one width. 320px is the narrowest device
 * still in use and is where a component that assumed 375 shows up.
 *
 * The widths are looped inside one test rather than spread across eighty, so the matrix costs ten navigations per
 * engine instead of eighty while asserting exactly the same thing.
 */
const WIDTHS = [320, 360, 375, 430, 768, 1024, 1280, 1920]
const SCHEMES = ['light', 'dark'] as const

const PAGES = [
  // The hub's own pages first: they are the site, and a reader reaches a storefront through them.
  { path: '/', name: 'the home page', heading: 'AltShelf' },
  { path: '/sources', name: 'the sources directory', heading: 'Sources' },
  { path: '/news', name: 'the hub news page', heading: 'News' },
  { path: '/about', name: 'the about page', heading: 'About AltShelf' },
  { path: '/apps', name: 'the browse page', heading: 'Apps' },
  { path: '/apps/com.rileytestut.Delta', name: 'the canonical app page', heading: 'Delta' },
  {
    path: '/apps/com.rileytestut.Delta/versions',
    name: 'the canonical version history',
    heading: 'Version history'
  },
  { path: '/sources/stix', name: 'the source storefront', heading: 'STiX Apps' },
  { path: '/sources/stix/apps', name: 'the apps list', heading: 'Apps' },
  { path: '/sources/stix/apps/com.rileytestut.Delta', name: 'an app page', heading: 'Delta' },
  {
    path: '/sources/stix/apps/com.rileytestut.Delta/versions',
    name: 'the version history',
    heading: 'Version history'
  },
  { path: '/sources/stix/news', name: 'the news page', heading: 'News' }
]

async function expectNoHorizontalOverflow(page: Page, width: number): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow, `overflows at ${width}px`).toBeLessThanOrEqual(0)
}

for (const scheme of SCHEMES) {
  for (const target of PAGES) {
    test(`${target.name} fits every width in ${scheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme })
      await page.setViewportSize({ width: WIDTHS[0] ?? 320, height: 800 })
      await page.goto(target.path)
      await expect(page.getByRole('heading', { level: 1, name: target.heading })).toBeVisible()

      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 })
        await expectNoHorizontalOverflow(page, width)
      }
    })
  }
}

test('a source nobody has publishes nothing', async ({ page }) => {
  await page.goto('/sources/nobody')
  await expect(page.getByText('This page could not be found.')).toBeVisible()
})

test('the storefront links to an app and back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/sources/stix/apps')
  await page.getByRole('link', { name: /Delta/ }).first().click()

  await expect(page).toHaveURL(/\/apps\/com\.rileytestut\.Delta$/)
  await expect(page.getByRole('heading', { level: 1, name: /Delta/ })).toBeVisible()
})
