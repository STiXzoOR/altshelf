import { expect, type Page, test } from '@playwright/test'

/**
 * The one interactive surface on the site, driven the way a visitor drives it.
 *
 * Everything asserted here is invisible to a component test: that the URL is the state, that reloading that URL
 * renders the same page on the server, and that the back button takes a reader back to the results they had.
 */
const WIDTHS = [320, 768, 1280]

/** The region that counts the results, and not the chrome's, which speaks when the network is lost. */
const count = (page: Page) => page.locator('main').getByRole('status').filter({ hasText: /app/ })

/**
 * Types into the field and waits for the island to have taken it.
 *
 * The field is server-rendered, so it accepts a value before React has hydrated and the first keystrokes can land
 * before anything is listening — which is invisible on a fast machine and reliable on a slow CI runner. Retrying
 * the whole interaction is what makes the assertion about the behaviour rather than about the timing.
 */
async function search(page: Page, query: string): Promise<void> {
  // The field says when the client has taken it over. A keystroke before that lands in the document and reaches
  // no handler; WebKit on a CI runner took long enough to hydrate that the whole retry window passed that way.
  // From `sm` the sidebar's field is the search, as the App Store's is, and the title's is the phone's (§19.7).
  const field = page.locator('[data-slot="sidebar-search"]')
  await expect(field).toHaveAttribute('data-hydrated', 'true', { timeout: 30_000 })
  // With nothing asked for the page shows the shelves rather than a count (§20.8), so the island itself is what
  // says it is there.
  await expect(page.locator('[data-slot="browse"]')).toBeVisible({ timeout: 15_000 })

  await expect(async () => {
    await field.locator('input[name="q"]').fill(query)
    await expect(page).toHaveURL(new RegExp(`\\?q=${query}`), { timeout: 3000 })
  }).toPass({ timeout: 20_000 })
}

/** Opens the sidebar's "AltShelf for <store>" menu and picks a store. */
async function chooseStore(page: Page, store: string): Promise<void> {
  await page.locator('[data-slot="store-menu-trigger"]').click()
  await page.getByRole('menuitemradio', { name: store, exact: true }).click()
}

test("a search is the reader's store's, and the store never enters the address", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/apps?q=clip')
  await expect(page.getByRole('link', { name: /Clip/ }).first()).toBeVisible()

  // Clip is PAL only: under Classic the same search matches nothing, on the server and in the island alike,
  // and the address still says only what was asked (ADR 0043).
  await chooseStore(page, 'Classic')

  await expect(page.getByText('Nothing for “clip”')).toBeVisible()
  await expect(page).toHaveURL(/\?q=clip$/)
})

test('typing a query puts it in the address', async ({ page }) => {
  await page.goto('/apps')

  await search(page, 'delta')
})

test('while a reader types, the page and its tab are named for the words the results answer', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/apps?q=clip')
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toHaveText('Results for “clip”')
  await expect(page).toHaveTitle('Results for “clip” · AltShelf')

  const form = page.locator('[data-slot="sidebar-search"]')
  await expect(form).toHaveAttribute('data-hydrated', 'true', { timeout: 30_000 })
  await form.getByRole('searchbox').fill('delta')
  await expect(heading).toHaveText('Results for “delta”')
  await expect(page).toHaveTitle('Results for “delta” · AltShelf')

  // The framework names the tab again on the way out and on the way back.
  const sections = page.getByRole('navigation', { name: 'Sections' })
  await sections.getByRole('link', { name: 'Sources' }).click()
  await expect(page).toHaveTitle('Sources · AltShelf')
  await page.goBack()
  await expect(heading).toHaveText('Results for “delta”')
  await expect(page).toHaveTitle('Results for “delta” · AltShelf')
  await sections.getByRole('link', { name: 'Apps' }).click()
  await expect(heading).toHaveText('Apps')
  await expect(page).toHaveTitle('Apps · AltShelf')
})

test('reloading that address renders the same results from the server', async ({ page }) => {
  await page.goto('/apps?q=delta')

  // No client fetch is needed for the first page, so the row is in the HTML rather than filled in afterwards.
  await expect(page.getByRole('link', { name: /Delta/ }).first()).toBeVisible()
  const server = await page.content()
  expect(server).toContain('Delta')
})

test('Games lists only games, and the old category address lands there', async ({ page, request }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/apps')
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Games' }).click()

  await expect(page).toHaveURL(/\/games$/)
  const main = page.getByRole('main')
  await expect(main.getByRole('heading', { level: 1, name: 'Games' })).toBeVisible()
  await expect(main.locator('[data-slot="hero-carousel"]')).toBeVisible()
  await expect(
    main.getByRole('region', { name: 'New and updated' }).getByRole('link', { name: /Delta/ })
  ).not.toHaveCount(0)
  // Clip is a utility, and Apps has it.
  await expect(main.locator('a[href$="/apps/com.rileytestut.Clip"]')).toHaveCount(0)

  await main.getByRole('link', { name: 'See All Emulators' }).click()
  await expect(page).toHaveURL(/\/games\/emulators$/)
  await expect(main.getByRole('list', { name: 'Emulators' }).getByRole('listitem')).toHaveCount(1)

  for (const prefix of ['', '/de']) {
    const moved = await request.get(`${prefix}/categories/games`, { maxRedirects: 0 })
    expect(moved.status()).toBe(308)
    expect(moved.headers()['location']).toBe(`${prefix}/games`)
  }
})

test('Apps has no games', async ({ page }) => {
  await page.goto('/apps')

  await expect(page.locator('[data-slot="apps-front"] a[href$="/apps/com.rileytestut.Clip"]')).not.toHaveCount(0)
  await expect(page.locator('[data-slot="apps-front"] [data-slot="lockup"][href*="Delta"]')).toHaveCount(0)
})

test("the old address keeps the reader's store and their language", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'altshelf-store', value: 'pal', url: baseURL ?? '' }])
  await page.goto('/de/categories/games')

  await expect(page).toHaveURL(/\/de\/games$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Spiele' })).toBeVisible()
  // Delta is a game for every store but PAL.
  await expect(page.locator('a[href$="/apps/com.rileytestut.Delta"]')).toHaveCount(0)
  await expect(page.locator('a[href$="/apps/org.dolphin-emu.dolphinios"]')).not.toHaveCount(0)
})

test('the back button restores the previous query', async ({ page }) => {
  await page.goto('/apps?q=delta')
  await search(page, 'clip')

  await page.goBack()
  await expect(page).toHaveURL(/\?q=delta/)
  // The words in the field are the ones of the page, and not the ones that were typed last.
  await expect(page.locator('[data-slot="sidebar-search"] input[name="q"]')).toHaveValue('delta')
})

test('an empty search says nothing matched rather than showing an empty list', async ({ page }) => {
  await page.goto('/apps?q=zzzzqqqq')

  await expect(page.getByText('Nothing for “zzzzqqqq”')).toBeVisible()
  await expect(page.getByRole('main').getByRole('link', { name: 'Submit a source' })).toBeVisible()
})

for (const width of WIDTHS) {
  test(`browse fits ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/apps?q=delta')
    // The search page names the query (spec §20.8, 2026-09-07).
    await expect(page.getByRole('heading', { level: 1, name: 'Results for “delta”' })).toBeVisible()

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, `overflows at ${width}px`).toBeLessThanOrEqual(0)
  })
}

test("the Apps tab is the App Store's Apps page with no query at all, and a list with one", async ({ page }) => {
  await page.goto('/apps')

  // §20.8: an address that asks for nothing shows the shelves and never an empty state; a sort shows the
  // list. The fixture's one app with screenshots is a game, so the hero is on Games.
  await expect(page.locator('[data-slot="apps-front"]')).toBeVisible()
  await expect(page.getByRole('link', { name: /Clip/ }).first()).toBeVisible()
  await expect(page.getByText('Nothing matched')).toHaveCount(0)

  await page.goto('/apps?sort=recent')
  await expect(page.locator('[data-slot="search-results-list"]')).toBeVisible()
  await expect(count(page)).toContainText(/app/)
})

test("a search is apps.apple.com's search page: the title names the query, the results are cards, and no count shows", async ({
  page
}) => {
  await page.goto('/apps?q=delta')

  await expect(page.getByRole('heading', { level: 1, name: 'Results for “delta”' })).toBeVisible()
  await expect(page.locator('[data-slot="search-card"]').first()).toBeVisible()
  await expect(page.locator('[data-slot="lockup"]:not([data-slot="search-card"] *)')).toHaveCount(0)
  // The count is for a screen reader alone: visually hidden, not gone.
  await expect(count(page)).toHaveClass(/sr-only/)
  await expect(count(page)).toContainText(/app/)
  // Three apps are the whole answer: nothing more to show.
  await expect(page.getByRole('button', { name: 'Show more' })).toHaveCount(0)
})

test('clearing the field brings the Apps page back with its shelves, from an address that carried a query', async ({
  page
}) => {
  // The reader arrived at a search, so the shelves were never rendered; clearing leaves the address to the server.
  await page.goto('/apps?q=delta')
  const field = page.locator('[data-slot="sidebar-search"]')
  await expect(field).toHaveAttribute('data-hydrated', 'true', { timeout: 30_000 })
  await expect(page.locator('[data-slot="search-card"]').first()).toBeVisible()

  await field.locator('input[name="q"]').fill('')

  await expect(page).toHaveURL(/\/apps$/, { timeout: 15_000 })
  await expect(page.locator('[data-slot="apps-front"]')).toBeVisible({ timeout: 15_000 })
  await expect(page.getByRole('heading', { level: 1, name: 'Apps' })).toBeVisible()
})

test("the server renders the reader's store, so the first paint is not an empty state", async ({ page, context }) => {
  // The island reads the cookie to key its query, and on the server it cannot: it answered 'all' while the page had
  // already read the reader's store and prepared that. The keys missed each other, so the HTML a reader was sent —
  // and everything a crawler ever sees — said nothing had matched (2026-09-08, found on production).
  await page.goto('/apps')
  await context.addCookies([{ name: 'altshelf-store', value: 'classic', url: page.url() }])

  const html = await (await page.request.get('/apps?q=delta')).text()
  // Without the scripts: the empty state's words are handed to the island as props, so they sit in the flight data
  // whether or not it renders. What matters is the markup a reader is sent.
  const markup = html.replaceAll(/<script[\s\S]*?<\/script>/gu, '')

  expect(markup).toContain('search-card')
  expect(markup).not.toContain('Nothing for')
})

test('a category is one list in the order the reader picks, and a tap on the sort is an address', async ({ page }) => {
  await page.goto('/categories/utilities')
  const main = page.getByRole('main')
  const sort = main.getByRole('navigation', { name: 'Sort' })
  await expect(main.getByRole('heading', { level: 1, name: 'Utilities' })).toBeVisible()
  await expect(sort.getByRole('link', { name: 'Most sources' })).toHaveAttribute('aria-current', 'page')
  await expect(main.getByRole('list', { name: 'Utilities' }).getByRole('listitem')).not.toHaveCount(0)

  await sort.getByRole('link', { name: 'A–Z' }).click()
  await expect(page).toHaveURL(/\/categories\/utilities\/name$/)
  await expect(sort.getByRole('link', { name: 'A–Z' })).toHaveAttribute('aria-current', 'page')

  await page.goBack()
  await expect(page).toHaveURL(/\/categories\/utilities$/)
  await expect(sort.getByRole('link', { name: 'Most sources' })).toHaveAttribute('aria-current', 'page')
})

test('a list has one address for each order and page, and no other', async ({ request }) => {
  for (const [asked, status, address] of [
    ['/categories/utilities/recent/1', 308, '/categories/utilities/recent'],
    ['/de/categories/utilities/sources', 308, '/de/categories/utilities'],
    ['/categories/utilities/nonsense', 404, undefined],
    ['/categories/utilities/recent/99', 404, undefined],
    ['/categories/utilities/recent/2/3', 404, undefined]
  ] as const) {
    const answer = await request.get(asked, { maxRedirects: 0 })

    expect(answer.status(), asked).toBe(status)
    expect(answer.headers()['location'], asked).toBe(address)
  }
})

test('the keyboard stays on the order it chose', async ({ page }) => {
  await page.goto('/categories/utilities')
  const byName = page.getByRole('navigation', { name: 'Sort' }).getByRole('link', { name: 'A–Z' })
  await byName.focus()
  await page.keyboard.press('Enter')

  await expect(page).toHaveURL(/\/categories\/utilities\/name$/)
  await expect(byName).toBeFocused()
})

test('a typo offers what is closest, and does not call it a result', async ({ page }) => {
  await page.goto('/apps?q=delda')
  const main = page.getByRole('main')

  await expect(main.getByText('Nothing for “delda”')).toBeVisible()
  await expect(main.getByRole('region', { name: 'Closest matches' }).getByRole('link', { name: /Delta/ })).toHaveCount(
    2
  )
})

test('a search finds sources beside the apps, and one control shows either', async ({ page }) => {
  await page.goto('/apps?q=e')
  const main = page.getByRole('main')
  await expect(main.getByRole('region', { name: 'Sources' }).getByRole('link', { name: /STiX Apps/ })).toBeVisible()

  await expect(async () => {
    await main.getByRole('button', { name: /^Sources · 2$/ }).click()
    await expect(main.locator('[data-slot="search-card"]')).toHaveCount(0, { timeout: 1000 })
  }).toPass({ timeout: 20_000 })
  await expect(main.getByRole('link', { name: /STiX Apps/ })).toBeVisible()
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

  test("the phone's Search button opens the Search tab, and a recent search returns", async ({ page }) => {
    await page.goto('/')
    await page.getByRole('navigation', { name: 'Tabs' }).getByRole('link', { name: 'Search' }).tap()
    await expect(page).toHaveURL(/\/search$/)
    const main = page.getByRole('main')
    await expect(main.getByRole('heading', { level: 1, name: 'Search' })).toBeVisible()

    const form = main.getByRole('search', { name: 'Search apps and sources' })
    await expect(form).toHaveAttribute('data-hydrated', 'true', { timeout: 30_000 })
    await form.locator('input[name="q"]').fill('delta')
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/apps\?q=delta$/)
    await expect(form.locator('input[name="q"]')).toHaveValue('delta')

    await page.goto('/search')
    await main.getByRole('region', { name: 'Recent' }).getByRole('link', { name: 'delta' }).tap()
    await expect(page).toHaveURL(/\/apps\?q=delta$/)

    await page.goto('/search')
    await main.getByRole('button', { name: 'Clear Recent' }).tap()
    await expect(main.getByRole('region', { name: 'Recent' })).toHaveCount(0)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })
})

test('the sidebar suggests as the reader types, from the keyboard alone', async ({ page }) => {
  const asked: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/v1/search')) {
      asked.push(new URL(request.url()).searchParams.get('q') ?? '')
    }
  })
  await page.goto('/sources')
  const form = page.locator('[data-slot="sidebar-search"]')
  await expect(form).toHaveAttribute('data-hydrated', 'true', { timeout: 30_000 })
  await form.locator('input').focus()
  const field = form.getByRole('combobox', { name: 'Search apps and sources' })
  await expect(field).toBeFocused()
  await page.keyboard.type('delta', { delay: 120 })

  const hits = page.getByRole('group', { name: 'Top hits' })
  await expect(hits.getByRole('option').first()).toContainText('Delta')
  // One word at a normal speed. `delay` is a floor, so a slow machine may pause once.
  expect(asked.length).toBeLessThanOrEqual(3)
  expect(asked.at(-1)).toBe('delta')

  await page.keyboard.press('Escape')
  await expect(page.getByRole('listbox')).toHaveCount(0)
  await expect(field).toHaveValue('delta')
  // The first opens it again, and the second goes into it.
  await page.keyboard.press('ArrowDown')
  await expect(hits.getByRole('option').first()).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await expect(hits.getByRole('option').first()).toHaveAttribute('data-highlighted')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/apps\/[^?]+$/)
})

test('Enter with nothing chosen sends the words, and the field remembers them', async ({ page }) => {
  await page.goto('/sources')
  const form = page.locator('[data-slot="sidebar-search"]')
  await expect(form).toHaveAttribute('data-hydrated', 'true', { timeout: 30_000 })
  await form.locator('input').focus()
  await expect(form.getByRole('combobox')).toBeFocused()
  await page.keyboard.type('delta')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/\/apps\?q=delta$/)

  await page.goto('/sources')
  await expect(form).toHaveAttribute('data-hydrated', 'true', { timeout: 30_000 })
  await form.locator('input').focus()
  await expect(page.getByRole('group', { name: 'Recent' }).getByRole('option', { name: 'delta' })).toBeVisible()
})

test('no page has the suggestions before the field is used', async ({ page }) => {
  const scripts: Promise<string>[] = []
  page.on('response', (response) => {
    if (new URL(response.url()).pathname.endsWith('.js')) {
      scripts.push(response.text().catch(() => ''))
    }
  })
  const loaded = async () => (await Promise.all(scripts)).some((script) => script.includes('aria-autocomplete'))
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  expect(scripts.length).toBeGreaterThan(10)
  expect(await loaded()).toBe(false)

  const form = page.locator('[data-slot="sidebar-search"]')
  await form.locator('input').focus()
  await expect(form.getByRole('combobox')).toBeFocused()
  expect(await loaded()).toBe(true)
})

test.describe('the suggestions on an iPad', () => {
  test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true })

  test('open over the panel its sidebar is in, and a tap follows one', async ({ page }) => {
    await page.goto('/sources')
    const panel = page.getByRole('dialog')
    await expect(async () => {
      await page.getByRole('button', { name: 'Show sidebar' }).tap()
      await expect(panel).toBeVisible({ timeout: 1000 })
    }).toPass({ timeout: 20_000 })
    await panel.getByRole('search').locator('input').tap()
    const field = panel.getByRole('combobox', { name: 'Search apps and sources' })
    await expect(field).toBeFocused()
    await field.pressSequentially('delta')
    await page.getByRole('group', { name: 'Top hits' }).getByRole('option').first().tap()

    await expect(page).toHaveURL(/\/apps\/[^?]+$/)
  })
})

test('a character that is syntax to the index is a search that finds nothing, and no error', async ({ request }) => {
  for (const typed of ['%22', '*', '%00', '%22%22', '%22zzzzqqqq', '%27', '%25', '%5C', '(', 'NEAR(']) {
    const answer = await request.get(`/api/v1/search?q=${typed}`)
    expect(answer.status(), typed).toBe(200)
    expect((await request.get(`/apps?q=${typed}`)).status(), typed).toBe(200)
  }
  expect(await (await request.get('/api/v1/search?q=%22')).json()).toMatchObject({ results: [], total: 0, sources: [] })
})
