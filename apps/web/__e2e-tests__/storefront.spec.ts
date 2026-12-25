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
  { path: '/', name: 'the home page', heading: 'Today' },
  { path: '/sources', name: 'the sources directory', heading: 'Sources' },
  { path: '/news', name: 'the hub news page', heading: 'News' },
  { path: '/news/stix/delta-1-7', name: 'one item of the news', heading: 'Delta 1.7 brings Nintendo DS support' },
  { path: '/nowhere/at/all', name: 'an address nobody has', heading: 'This page isn’t on the shelf' },
  { path: '/catalogue', name: 'the list of apps and games', heading: 'Apps and games' },
  { path: '/about', name: 'the about page', heading: 'About AltShelf' },
  { path: '/guide', name: 'the guide', heading: 'How installing works' },
  { path: '/status', name: 'source health', heading: 'Source health' },
  { path: '/apps', name: 'the browse page', heading: 'Apps' },
  { path: '/apps/com.rileytestut.Delta', name: 'the canonical app page', heading: 'Delta' },
  {
    path: '/apps/com.rileytestut.Delta/versions',
    name: 'the canonical version history',
    heading: 'Version History'
  },
  { path: '/sources/stix', name: 'the source storefront', heading: 'STiX Apps' },
  { path: '/sources/stix/apps', name: 'the apps list', heading: 'Apps' },
  { path: '/sources/stix/apps/com.rileytestut.Delta', name: 'an app page', heading: 'Delta' },
  {
    path: '/sources/stix/apps/com.rileytestut.Delta/versions',
    name: 'the version history',
    heading: 'Version History'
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

/**
 * The page clips what runs off its side, so a title that is too long for a phone is cut without the page growing any
 * wider, and the check above stays green. This one measures the words themselves, in German, whose words are longer.
 */
for (const target of PAGES) {
  test(`${target.name} keeps its German title on a 320px screen`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 })
    await page.goto(target.path === '/' ? '/de' : `/de${target.path}`)
    const title = page.getByRole('heading', { level: 1 }).first()
    await expect(title).toBeVisible()

    // The text and not the heading's box, which stays as wide as its column when a long word runs out of it.
    const right = await title.evaluate((heading) => {
      const words = document.createRange()
      words.selectNodeContents(heading)
      return words.getBoundingClientRect().right
    })
    expect(right).toBeLessThanOrEqual(320)
  })
}

test('a source nobody has publishes nothing', async ({ page }) => {
  await page.goto('/sources/nobody')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page isn’t on the shelf')
})

test('an address nobody has offers what is closest to it, in the reader’s language', async ({ page }) => {
  await page.goto('/apps/com.example.delta')
  const closest = page.getByRole('region', { name: 'Closest matches' })
  await expect(closest.getByRole('link').first()).toHaveAttribute('href', '/apps/com.rileytestut.Delta')
  await expect(closest.getByRole('button', { name: /^Get/ }).first()).toBeVisible()

  await page.goto('/de/nirgendwo')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Diese Seite steht nicht im Regal')
  await page.getByRole('link', { name: 'Zu Heute' }).click()
  await expect(page).toHaveURL(/\/de$/)
})

test('a story leads from its card to a page with its app and the way back', async ({ page }) => {
  await page.goto('/news')
  await page.getByRole('link', { name: 'Delta 1.7 brings Nintendo DS support' }).click()
  await expect(page).toHaveURL(/\/news\/stix\/delta-1-7$/)

  const story = page.getByRole('region', { name: 'In this story' })
  await expect(story.getByRole('button', { name: 'Get Delta' })).toBeVisible()
  await page.getByRole('main').getByRole('link', { name: 'News', exact: true }).click()
  await expect(page).toHaveURL(/\/news$/)
})

test('the storefront links to an app and back', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/sources/stix/apps')
  await page.getByRole('link', { name: /Delta/ }).first().click()

  await expect(page).toHaveURL(/\/apps\/com\.rileytestut\.Delta$/)
  await expect(page.getByRole('heading', { level: 1, name: /Delta/ })).toBeVisible()
})

/**
 * §19.10: the App Store anatomy, asserted end to end. The unit tests prove each page's parts; these prove that the
 * built site puts them in §19.7's order with the seeded catalogue behind them.
 */
const inOrder = (headings: readonly string[], wanted: readonly string[]): readonly string[] =>
  headings
    .map((heading) => heading.trim())
    .flatMap((heading) => {
      const match = wanted.find((word) => heading.startsWith(word))
      return match === undefined ? [] : [match]
    })

/** The seeded catalogue's pictures are at addresses that do not exist, so a test that looks at them answers for them. */
const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
)

test('the app page is the product page, in the order §19.7 fixes', async ({ page }) => {
  await page.route(/_next\/image|\.(png|jpe?g|webp)$/, (route) =>
    route.fulfill({ contentType: 'image/png', body: PIXEL })
  )
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/apps/com.rileytestut.Delta')
  const hero = page.locator('[data-slot="hero"]')

  await expect(hero.getByRole('heading', { level: 1, name: 'Delta' })).toBeVisible()
  await expect(hero.getByRole('button', { name: 'Get' })).toBeVisible()
  await expect(hero.getByRole('button', { name: 'Copy link' })).toBeVisible()
  await expect(page.locator('[data-slot="ribbon"]').first()).toBeVisible()
  await expect(page.locator('[data-slot="screenshots"]')).toBeVisible()

  const wanted = ['Preview', 'What’s New', 'About', 'Available from', 'Information', 'More from STiX Apps']
  expect(inOrder(await page.getByRole('heading', { level: 2 }).allTextContents(), wanted)).toEqual(wanted)
})

test('a screenshot that cannot be had leaves the page, and Preview with the last of them', async ({ page }) => {
  await page.route(/_next\/image|\.(png|jpe?g|webp)$/, (route) => route.fulfill({ status: 404 }))
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/apps/com.rileytestut.Delta')

  await expect(page.locator('[data-slot="screenshots"]')).toBeHidden()
  await expect(page.getByRole('heading', { level: 2, name: 'What’s New' })).toBeVisible()
})

test('on a desktop, Version History opens a dialog over the app page and Escape returns to it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/apps/com.rileytestut.Delta')
  const link = page.getByRole('link', { name: /^Version History/ })
  await link.click()

  const dialog = page.getByRole('dialog', { name: 'Version History' })
  await expect(dialog.locator('[data-slot="version-list"] > li').first()).toBeVisible()
  await expect(page).toHaveURL(/\/apps\/com\.rileytestut\.Delta$/)

  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(link).toBeFocused()
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test('Version History pushes a page with a back button', async ({ page }) => {
    await page.goto('/apps/com.rileytestut.Delta')
    await page.getByRole('link', { name: /^Version History/ }).tap()

    await expect(page).toHaveURL(/\/versions$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Version History' })).toBeVisible()
    await page.getByRole('main').getByRole('link', { name: 'Back' }).tap()
    await expect(page).toHaveURL(/\/apps\/com\.rileytestut\.Delta$/)
  })
})

test('the home is Today: a story first, an app beside a source’s picks, then what is new and the spotlight', async ({
  page
}) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  const main = page.getByRole('main')
  const lead = main.locator('[data-slot="editorial-card"]').first()

  await expect(main.getByText('Thursday 3 September')).toBeVisible()
  await expect(lead.getByRole('heading', { level: 2 })).toHaveText('Delta 1.7 brings Nintendo DS support')
  await expect(lead.getByRole('button', { name: 'Get Delta' })).toBeVisible()

  const wanted = [
    'Delta 1.7 brings Nintendo DS support',
    'Every bill in one place',
    'Picks from Harbour Tools',
    'New and updated',
    'STiX Apps',
    'Carried by the most sources',
    'Sources to start with',
    'News'
  ]
  expect(inOrder(await main.getByRole('heading', { level: 2 }).allTextContents(), wanted)).toEqual(wanted)
})

test('what is new, and what the most carry, lead to a list with the games in it', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'See All New and updated' }).click()

  await expect(page).toHaveURL(/\/catalogue\/recent$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Apps and games' })).toBeVisible()
  const list = page.getByRole('list', { name: 'Apps and games' })
  await expect(list.getByRole('link', { name: /DolphiniOS/ })).toBeVisible()
  await expect(list.getByRole('link', { name: /Clip/ })).toBeVisible()
})

test('the source page opens as the product page, and shelves its sections in order', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/sources/stix')
  const hero = page.locator('[data-slot="hero"]')

  await expect(hero.getByRole('heading', { level: 1, name: 'STiX Apps' })).toBeVisible()
  await expect(hero.getByRole('button', { name: 'Add STiX Apps' })).toBeVisible()
  await expect(page.locator('[data-slot="ribbon"]').first()).toBeVisible()
  const card = page.locator('[data-slot="editorial-card"]')
  await expect(card).toHaveCount(1)
  await expect(card).toContainText('STiX Apps')

  const wanted = ['Apps', 'News', 'Information']
  expect(inOrder(await page.getByRole('heading', { level: 2 }).allTextContents(), wanted)).toEqual(wanted)
})

test('a pre-release listing says so on its row', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/sources/stix/apps')

  // Another app on the shelf has a label of its own, so this looks at the pre-release one's row.
  const row = page.locator('[data-slot="lockup"]').filter({ hasText: 'Delta Beta' })
  await expect(row.locator('[data-slot="lockup-label"]')).toHaveText(['Beta'])
})

test('on a phone a source’s app page keeps the tab bar, with Sources lit', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/sources/stix/apps/com.rileytestut.Delta')

  const tabs = page.getByRole('navigation', { name: 'Tabs' })
  await expect(tabs.getByRole('link', { name: 'Sources' })).toHaveAttribute('aria-current', 'page')
  await tabs.getByRole('link', { name: 'Sources' }).click()
  await expect(page).toHaveURL(/\/sources$/)
})

test('the directory filters by trust through the address and pages beyond its end gracefully', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/sources')
  await expect(page.getByRole('link', { name: 'STiX Apps', exact: true })).toBeVisible()

  const filter = page.getByRole('group', { name: 'Trust' })
  await filter.getByRole('button', { name: 'Developer' }).click()
  await expect(page).toHaveURL(/trust=developer/)
  await expect(page.getByRole('link', { name: 'STiX Apps', exact: true })).toBeVisible()

  await filter.getByRole('button', { name: 'Unverified' }).click()
  await expect(page).toHaveURL(/trust=unverified/)
  await expect(page.getByText('No sources here')).toBeVisible()

  // Leaving the filter, a source is found by its words, and one nobody has leads to submitting it.
  await page.getByRole('link', { name: 'See every source' }).click()
  await expect(page).toHaveURL(/\/sources$/)
  await page.getByRole('searchbox', { name: 'Search sources' }).fill('stix')
  await expect(page).toHaveURL(/q=stix/)
  await expect(page.getByRole('link', { name: 'STiX Apps', exact: true })).toBeVisible()
  await page.getByRole('searchbox', { name: 'Search sources' }).fill('nobody has this')
  await expect(page.getByText('No source by that name')).toBeVisible()

  // One page of sources shows no pagination, and an address past the end shows the empty state, not an error.
  await page.goto('/sources')
  await expect(page.getByRole('navigation', { name: 'Pages' })).toHaveCount(0)
  await page.goto('/sources?page=2')
  await expect(page.getByText('No sources here')).toBeVisible()
})
