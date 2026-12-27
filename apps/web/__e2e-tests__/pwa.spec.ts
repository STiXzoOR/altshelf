import { expect, type Page, test } from '@playwright/test'
import { KEPT_PICTURES } from '../lib/shell-pictures.ts'
import { type StallingServer, stallingServer } from './support/stalling-server.ts'

/**
 * The site without a network (redesign spec §7.4): what the service worker keeps, for whom, and what it never does.
 *
 * Chromium only: Playwright lets a test see and stop a worker's requests in no other browser. What is left for an
 * iPhone is looked at by hand.
 */
test.use({ serviceWorkers: 'allow' })
test.skip(({ browserName }) => browserName !== 'chromium', 'Playwright drives a service worker in Chromium alone')

const DELTA = '/apps/com.rileytestut.Delta'

/** Opens a page and waits until the worker has it. */
async function open(page: Page, path: string): Promise<void> {
  await page.goto(path)
  await kept(page, path)
}

const keptPages = (page: Page): Promise<string[]> =>
  page.evaluate(async () => {
    const cache = await caches.open('pages')
    return (await cache.keys()).map((request) => request.url.slice(location.origin.length))
  })

async function kept(page: Page, path: string): Promise<void> {
  await expect.poll(() => keptPages(page), { message: `${path} is kept` }).toContain(path)
}

/** The first visit, up to the moment the worker serves the page. */
async function install(page: Page): Promise<void> {
  await page.goto('/about')
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
}

async function chooseStore(page: Page, store: string): Promise<void> {
  await page.locator('[data-slot="store-menu-trigger"]').click()
  await page.getByRole('menuitemradio', { name: store, exact: true }).click()
  await expect(page.locator('[data-slot="store-menu-trigger"]')).toContainText(store)
}

const offline = (page: Page) => page.getByRole('heading', { level: 1, name: 'You’re offline' })

test('the worker takes the whole site on the first visit, and keeps the page that visit opened', async ({
  page,
  baseURL
}) => {
  await install(page)

  expect(await page.evaluate(async () => (await navigator.serviceWorker.ready).scope)).toBe(`${baseURL}/`)
  await kept(page, '/about')

  await page.reload()
  expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true)
})

test('a page the reader opened is there without a network, and says so', async ({ page, context }) => {
  await install(page)
  await open(page, DELTA)

  await context.setOffline(true)
  await page.reload()

  await expect(page.getByRole('heading', { level: 1, name: 'Delta' })).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Showing what you saw last' })).toBeVisible()
  // Mature artwork is blurred by the document itself, and the kept one is the same document.
  await expect(page.locator('html')).toHaveAttribute('data-nsfw', 'blur')

  await context.setOffline(false)
  await expect(page.getByText('Showing what you saw last')).toHaveCount(0)
})

test('a Get waits for the network, says why, and is itself again without a reload', async ({ page, context }) => {
  await install(page)
  await open(page, DELTA)
  const get = page.locator('main [data-slot="get-button"]:visible').first()
  await expect(get).toHaveAccessibleName('Get Delta')
  await get.evaluate((button) => {
    button.dataset['seen'] = 'yes'
  })

  await context.setOffline(true)
  await expect(page.getByText('Showing what you saw last')).toBeVisible()
  await expect(get).toHaveAccessibleName('Get Delta, unavailable while offline')
  await expect(get).toBeDisabled()
  await get.focus()
  await expect(get).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await context.setOffline(false)
  await expect(page.getByText('Showing what you saw last')).toHaveCount(0)
  await expect(get).toBeEnabled()
  // The same button: nothing was loaded again.
  await expect(get).toHaveAttribute('data-seen', 'yes')
  await get.click()
  await expect(page.getByRole('dialog', { name: 'Get Delta' })).toBeVisible()
})

test('the icons a page can need are there without a network, though none was drawn before', async ({
  page,
  context
}) => {
  await install(page)
  await context.setOffline(true)

  // As Next writes them, with the deployment's name, and as they are.
  const drawn = await page.evaluate(
    (paths) =>
      Promise.all(
        paths.map(async (path) => {
          const picture = new Image()
          picture.src = path
          await picture.decode().catch(() => undefined)
          return picture.naturalWidth > 0
        })
      ),
    KEPT_PICTURES.flatMap((path) => [path, `${path}?dpl=another`])
  )
  expect(drawn).not.toContain(false)
  // The first look at this would pass on the browser's own cache, if the worker had not asked for them itself.
  await expect(page.locator('[data-slot="store-icon-image"]')).toHaveCount(0)
})

test('an icon that cannot be had does not keep the worker away', async ({ page, baseURL }) => {
  const server = await stallingServer(baseURL ?? '')
  server.refuse('/icons/stores/feather.webp')
  await page.goto(`${server.url}/about`)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)

  const held = await page.evaluate(async () => {
    const keys = await (await caches.open('shell')).keys()
    return keys.map((request) => new URL(request.url).pathname)
  })
  expect(held.toSorted()).toEqual(KEPT_PICTURES.filter((path) => !path.includes('feather')).toSorted())
  await server.close()
})

test('a link shared to the app is read by a page that is never kept', async ({ page }) => {
  await install(page)
  await shareTo(page, { text: 'https://nobody-7431.example/apps.json' })
  await expect(page.getByRole('heading', { level: 1, name: 'Not on AltShelf yet' })).toBeVisible()
  await page.goto('/de/share')
  await open(page, '/about')

  expect((await keptPages(page)).filter((path) => path.endsWith('/share'))).toEqual([])
})

test('on a phone the banner stands under the bar an app’s page has once it is scrolled', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(DELTA)
  await context.setOffline(true)
  const banner = page.locator('[data-slot="offline-banner-capsule"]')
  await expect(banner).toBeVisible()
  await page.evaluate(() => window.scrollTo(0, 900))
  const bar = page.locator('[data-slot="product-bar"]')

  // The reader's own text size is the root's, and an iPhone goes to about twice the usual one.
  for (const size of ['16px', '23px', '32px']) {
    await page.evaluate((fontSize) => {
      document.documentElement.style.fontSize = fontSize
    }, size)
    await expect(bar).toBeInViewport({ ratio: 1 })
    const barBox = await bar.boundingBox()
    const bannerBox = await banner.boundingBox()
    const gap = (bannerBox?.y ?? 0) - ((barBox?.y ?? 0) + (barBox?.height ?? 0))
    expect(gap, size).toBeGreaterThanOrEqual(4)
    expect(gap, size).toBeLessThanOrEqual(28)
  }
})

test('a page the router brought is kept as a page, and is there after a reload and by a link', async ({
  page,
  context
}) => {
  await install(page)
  await open(page, '/')
  const sources = page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Sources' })
  await sources.click()
  await expect(page).toHaveURL(/\/sources$/)
  await kept(page, '/sources')

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Sources' })).toBeVisible()

  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Today' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
})

/** The offline pages the worker has, by their address. */
const offlinePages = (page: Page): Promise<string[]> =>
  page.evaluate(async () => {
    const cache = await caches.open('offline')
    return (await cache.keys()).map((request) => new URL(request.url).pathname)
  })

test('a visit has the offline page in one language, and in another once the reader has chosen it', async ({
  page,
  baseURL
}) => {
  const server = await stallingServer(baseURL ?? '')
  await page.goto(server.url)
  await kept(page, '/')
  await page.waitForLoadState('networkidle')
  expect(server.asked.filter((address) => address.includes('/offline'))).toEqual(['/offline'])
  expect(await offlinePages(page)).toEqual(['/offline'])

  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('link', { name: 'Deutsch' }).click()
  await expect(page).toHaveURL(/\/de$/)
  await expect.poll(() => offlinePages(page)).toEqual(['/offline', '/de/offline'])
  await server.close()
})

test('a page never opened is the offline page, in the reader’s language, with a way on', async ({ page, context }) => {
  await install(page)
  await open(page, '/')
  await context.setOffline(true)

  await page.goto('/sources/stix/news')
  await expect(offline(page)).toBeVisible()
  await expect(page.getByText('Showing what you saw last')).toHaveCount(0)
  // Whole: its styles are there, and it answers a press.
  expect(await page.evaluate(() => document.styleSheets.length)).toBeGreaterThan(0)
  await page.getByRole('link', { name: 'Go to Today' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()

  // A link somebody sent them: German is not theirs, and was never fetched.
  await page.goto('/de/sources/stix/news')
  await expect(offline(page)).toBeVisible()
})

test.describe('a reader whose browser asks for German first', () => {
  test.use({ locale: 'de-DE' })

  test('opens the installed app without a network on the page they have', async ({ page, context }) => {
    await install(page)
    await page.goto('/')
    await expect(page).toHaveURL(/\/de$/)
    await kept(page, '/de')

    await context.setOffline(true)
    await page.goto('/')
    await expect(page).toHaveURL(/\/de$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Heute' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'de')
  })

  test('has the offline page in German at an address without a language, and a way on from it', async ({
    page,
    context
  }) => {
    await install(page)
    await open(page, '/de')
    await context.setOffline(true)

    await page.goto('/sources/stix/news')
    await expect(page.getByRole('heading', { level: 1, name: 'Du bist offline' })).toBeVisible()
    await page.getByRole('main').locator('a[href="/de"]').click()
    await expect(page.getByRole('heading', { level: 1, name: 'Heute' })).toBeVisible()
  })

  test('has English where they read the site in English', async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: 'NEXT_LOCALE', value: 'en-GB', url: baseURL ?? '' }])
    await install(page)
    await open(page, '/apps')
    await open(page, '/de')
    await context.setOffline(true)

    await page.goto('/')
    await expect(offline(page)).toBeVisible()
  })
})

test('a reader who chose German after English opens the installed app in German without a network', async ({
  page,
  context
}) => {
  await install(page)
  await open(page, '/')
  await page.getByRole('button', { name: 'Settings', exact: true }).click()
  await page.getByRole('dialog', { name: 'Settings' }).getByRole('link', { name: 'Deutsch' }).click()
  await expect(page).toHaveURL(/\/de$/)
  await kept(page, '/de')

  await context.setOffline(true)
  await page.goto('/')
  await expect(page).toHaveURL(/\/de$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Heute' })).toBeVisible()
})

test.describe('a German reader who had read in English', () => {
  test.use({ locale: 'de-DE' })
  const choose = async (page: Page, settings: string, language: string) => {
    await page.getByRole('button', { name: settings, exact: true }).click()
    await page.getByRole('dialog', { name: settings }).getByRole('link', { name: language }).click()
  }

  test('has their page and the offline page in the language they choose, without a network', async ({
    page,
    context
  }) => {
    await install(page)
    await choose(page, 'Einstellungen', 'English (UK)')
    await expect(page).toHaveURL(/[^e]\/about$/)
    await open(page, '/apps')
    await choose(page, 'Settings', 'Deutsch')
    await expect(page).toHaveURL(/\/de\/apps$/)
    await kept(page, '/de/apps')
    await context.setOffline(true)

    await page.goto('/sources/stix/news')
    await expect(page.getByRole('heading', { level: 1, name: 'Du bist offline' })).toBeVisible()
    await page.goto('/de/apps')
    await choose(page, 'Einstellungen', 'English (UK)')
    await expect(page).toHaveURL(/[^eB]\/apps$/)
    await expect(page.getByRole('heading', { level: 1, name: 'Apps' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB')

    await page.goto('/sources/stix/news')
    await expect(offline(page)).toBeVisible()
  })
})

test('a language chosen without a network leads to the page that is kept in it', async ({ page, context }) => {
  await install(page)
  await open(page, '/apps')
  await context.setOffline(true)

  // Where a link to the default language leads, and only the network knows the way on from there.
  await page.goto('/en-GB/apps')
  await expect(page).toHaveURL(/[^B]\/apps$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Apps' })).toBeVisible()
})

test('the offline page gives way to the page that was asked for once the network is back', async ({
  page,
  context
}) => {
  await install(page)
  await context.setOffline(true)
  await page.goto(DELTA)
  await expect(offline(page)).toBeVisible()

  await context.setOffline(false)

  await expect(page.getByRole('heading', { level: 1, name: 'Delta' })).toBeVisible()
  await expect(page).toHaveURL(new RegExp(`${DELTA}$`))
})

test('after a store switch no page of the old store is shown', async ({ page, context }) => {
  await install(page)
  await open(page, '/sources/stix/apps')
  await open(page, '/')
  const delta = page.locator(`main a[href$="${DELTA}"]`)
  await expect(delta.first()).toBeVisible()

  await chooseStore(page, 'PAL')
  await expect(delta).toHaveCount(0)
  // The other page went with the switch, and this one is kept again as the new store's.
  await expect.poll(() => keptPages(page)).toEqual(['/'])
  await context.setOffline(true)

  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
  await expect(page.locator('[data-slot="store-menu-trigger"]')).toContainText('PAL')
  await expect(delta).toHaveCount(0)

  await page.goto('/sources/stix/apps')
  await expect(offline(page)).toBeVisible()
})

/** Safari ends a cookie that a script wrote after seven days. The record of the choice stays. */
test('a store whose cookie is gone comes back, with the pages kept for it', async ({ page, context }) => {
  await install(page)
  await open(page, '/')
  await chooseStore(page, 'PAL')
  await expect.poll(() => keptPages(page)).toEqual(['/'])
  await open(page, '/sources/stix')
  await context.clearCookies({ name: 'altshelf-store' })

  // Safari brings several tabs back at once. This one is asked for without the cookie, and runs after the other.
  const second = await context.newPage()
  const debug = await context.newCDPSession(second)
  await debug.send('Debugger.enable')
  const isHeld = new Promise<void>((resolve) => {
    debug.once('Debugger.paused', () => resolve())
  })
  // With the debugger on, the document stops here, before any script of its own. Without it this is nothing.
  await second.addInitScript('debugger')
  await second.goto('/apps', { waitUntil: 'commit' })
  await isHeld

  await page.goto('/')

  // Not a word of the page that came without the cookie is left, on the screen or in what is kept.
  await expect(page.locator('[data-slot="store-menu-trigger"]')).toContainText('PAL')
  await expect(page.locator(`main a[href$="${DELTA}"]`)).toHaveCount(0)
  const cookies = await context.cookies()
  expect(cookies.find((cookie) => cookie.name === 'altshelf-store')?.value).toBe('pal')

  await debug.send('Debugger.resume')
  await debug.detach()
  await expect(second.locator('[data-slot="store-menu-trigger"]')).toContainText('PAL')
  await expect(second.getByRole('heading', { level: 1, name: 'Apps' })).toBeVisible()
  await expect(second.locator(`main a[href$="${DELTA}"]`)).toHaveCount(0)
  await expect.poll(async () => (await keptPages(page)).toSorted()).toEqual(['/', '/apps', '/sources/stix'])

  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()
  await expect(page.locator(`main a[href$="${DELTA}"]`)).toHaveCount(0)
  await second.reload()
  await expect(second.getByRole('heading', { level: 1, name: 'Apps' })).toBeVisible()
  await expect(second.locator(`main a[href$="${DELTA}"]`)).toHaveCount(0)
})

test('the offline page stands still for a reader with a store, where the browser takes itself to be online', async ({
  page,
  baseURL
}) => {
  const server = await stallingServer(baseURL ?? '')
  await page.goto(`${server.url}/about`)
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
  await chooseStore(page, 'PAL')
  await kept(page, '/about')
  await server.close()
  let opened = 0
  page.on('domcontentloaded', () => {
    opened += 1
  })
  await page.goto(server.url + DELTA)
  await expect(offline(page)).toBeVisible()
  expect(await page.evaluate(() => navigator.onLine)).toBe(true)

  // Long enough for a page that asks for itself to have come round again.
  await page.waitForTimeout(2000)
  expect(opened).toBe(1)
})

test('a page reached by the pagination’s kind of link is kept, though only its query changed', async ({
  page,
  context
}) => {
  await install(page)
  await open(page, '/sources')
  await page.evaluate(() => window.history.pushState(null, '', '/sources?page=2'))
  await kept(page, '/sources?page=2')
  await context.setOffline(true)
  await page.reload()

  await expect(page.getByRole('heading', { level: 1, name: 'Sources' })).toBeVisible()
})

test('a store chosen without a network shows the offline page, and not the old store’s', async ({ page, context }) => {
  await install(page)
  await open(page, '/')
  await context.setOffline(true)

  await page.locator('[data-slot="store-menu-trigger"]').click()
  await page.getByRole('menuitemradio', { name: 'PAL', exact: true }).click()

  await expect(offline(page)).toBeVisible()
  await page.reload()
  await expect(offline(page)).toBeVisible()
})

test('nothing is kept but pages that went well: no search, no error, no API, no submit flow, no other origin', async ({
  page
}) => {
  await install(page)
  await page.goto('/apps/there.is.no.such.app')
  await page.goto('/api/v1/sources')
  await page.goto('/sources?submit=true')
  await page.goto('/submit')
  await page.goto('/apps?q=delta')
  // Typed, one address a letter: none of them is asked for as a page.
  await page.getByRole('searchbox').first().fill('clip')
  await page.waitForTimeout(1000)

  expect((await keptPages(page)).toSorted()).toEqual(['/about'])
  const everything = await page.evaluate(async () => {
    const names = await caches.keys()
    const requests = await Promise.all(names.map(async (name) => (await caches.open(name)).keys()))
    return requests.flat().map((request) => request.url)
  })
  expect(everything.filter((url) => new URL(url).origin !== new URL(page.url()).origin)).toEqual([])
  expect(everything.filter((url) => url.includes('/api/') || url.includes('_rsc='))).toEqual([])
})

test('a search is not there without a network, and the offline page answers it', async ({ page, context }) => {
  await install(page)
  await page.goto('/apps?q=delta')
  await context.setOffline(true)
  await page.goto('/apps?q=delta')

  await expect(offline(page)).toBeVisible()
})

test('while there is a network the page is the network’s, however new the kept one is', async ({ page }) => {
  await install(page)
  await open(page, DELTA)
  await page.evaluate(async (path) => {
    const cache = await caches.open('pages')
    await cache.put(path, new Response('<h1>An old page</h1>', { headers: { 'content-type': 'text/html' } }))
  }, DELTA)

  await page.reload()

  await expect(page.getByRole('heading', { level: 1, name: 'Delta' })).toBeVisible()
})

test.describe('a network that does not answer', () => {
  let server: StallingServer

  test.beforeEach(async ({ page, baseURL }) => {
    server = await stallingServer(baseURL ?? '')
    await page.goto(`${server.url}/about`)
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    await page.goto(server.url + DELTA)
    await kept(page, DELTA)
    await page.goto(server.url)
    await kept(page, '/')
    server.stall(DELTA)
  })

  test.afterEach(async () => {
    await server.close()
  })

  test('gives way to the kept page after three seconds', async ({ page }) => {
    const started = Date.now()
    await page.goto(server.url + DELTA, { waitUntil: 'commit' })

    await expect(page.getByRole('heading', { level: 1, name: 'Delta' })).toBeVisible()
    expect(Date.now() - started).toBeGreaterThan(2500)
  })

  test('is waited for by a link, and the address opened anew has the kept page', async ({ page }) => {
    await page.locator(`main a[href$="${DELTA}"]`).first().click()
    await page.waitForTimeout(4000)
    // A tap is never given up for the worker (`worker-speed.spec.ts`).
    await expect(page.getByRole('heading', { level: 1, name: 'Today' })).toBeVisible()

    await page.goto(server.url + DELTA, { waitUntil: 'commit' })
    await expect(page.getByRole('heading', { level: 1, name: 'Delta' })).toBeVisible({ timeout: 12_000 })
  })
})

test('a first visit downloads no script and no style twice, though the worker keeps them all', async ({
  page,
  baseURL
}) => {
  const server = await stallingServer(baseURL ?? '')
  await page.goto(server.url)
  await kept(page, '/')
  // What the offline page names is kept with it.
  await expect
    .poll(() => page.evaluate(async () => (await (await caches.open('assets')).keys()).length))
    .toBeGreaterThan(5)
  await page.waitForLoadState('networkidle')

  const files = server.asked.filter((address) => /^\/_next\/static\/.+\.(?:js|css)/.test(address))
  const names = files.map((address) => address.replace(/\?.*/, ''))
  expect(names.length).toBeGreaterThan(5)
  expect(names.toSorted()).toEqual([...new Set(names)].toSorted())
  await server.close()
})

test('a kept page whose scripts are gone gives way to the offline page, and never to a blank one', async ({
  page,
  context
}) => {
  await install(page)
  await open(page, DELTA)
  // An older deployment's page: it names a script that nobody has any more.
  await page.evaluate(async (path) => {
    const cache = await caches.open('pages')
    const html = await (await cache.match(path))?.text()
    const old = html?.replace(/\/_next\/static\/chunks\/[^"?]+\.js/, '/_next/static/chunks/gone.js') ?? ''
    await cache.put(path, new Response(old, { headers: { 'content-type': 'text/html' } }))
  }, DELTA)
  await context.setOffline(true)

  await page.reload()

  await expect(offline(page)).toBeVisible()
})

/** What Android does with a link shared to the installed app: it posts the form the manifest describes. */
async function shareTo(page: Page, fields: Record<string, string>): Promise<void> {
  await page.evaluate((values) => {
    const form = document.createElement('form')
    form.method = 'post'
    form.action = '/share'
    for (const [name, value] of Object.entries(values)) {
      const input = document.createElement('input')
      input.name = name
      input.value = value
      form.append(input)
    }
    document.body.append(form)
    form.submit()
  }, fields)
}

/** Every address asked of the server, by the page or by the worker. */
function addressesAsked(page: Page): string[] {
  const asked: string[] = []
  page.context().on('request', (request) => asked.push(`${request.url()} ${request.postData() ?? ''}`))
  return asked
}

test('a page of AltShelf shared to the app opens', async ({ page }) => {
  await install(page)

  await shareTo(page, { title: 'Delta', text: 'https://altshelf.app/apps/com.rileytestut.Delta' })

  await expect(page).toHaveURL(/\/apps\/com\.rileytestut\.Delta$/)
  await expect(page.getByRole('heading', { level: 1, name: 'Delta' })).toBeVisible()
})

test('a German page shared by a German reader opens in German, with the language in its address once', async ({
  page,
  context,
  baseURL
}) => {
  await context.addCookies([{ name: 'NEXT_LOCALE', value: 'de', url: baseURL ?? '' }])
  await install(page)

  await shareTo(page, { text: 'https://altshelf.app/de/apps/com.rileytestut.Delta' })

  await expect(page).toHaveURL(`${baseURL}/de/apps/com.rileytestut.Delta`)
  await expect(page.getByRole('heading', { level: 1, name: 'Delta' })).toBeVisible()
})

test('a source AltShelf does not have is offered for submission, and nothing about it is sent', async ({ page }) => {
  await install(page)
  const asked = addressesAsked(page)

  await shareTo(page, { text: 'https://nobody-7431.example/apps.json' })

  await expect(page.getByRole('heading', { level: 1, name: 'Not on AltShelf yet' })).toBeVisible()
  expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe('/share')
  await page.getByRole('main').getByRole('link', { name: 'Submit a source' }).click()
  await expect(page.getByLabel('Source URL')).toHaveValue('https://nobody-7431.example/apps.json')

  // The post itself is the browser's to the worker, which answers it.
  expect(asked.filter((line) => line.includes('nobody-7431') && !line.includes('/share '))).toEqual([])
})

test.describe('a new deployment', () => {
  let server: StallingServer

  test.beforeEach(async ({ page, baseURL }) => {
    server = await stallingServer(baseURL ?? '')
    await page.goto(`${server.url}/about`)
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null)
    await page.goto(server.url + DELTA)
    await kept(page, DELTA)
  })

  test.afterEach(async () => {
    await server.close()
  })

  const deploymentOf = (page: Page) => page.evaluate(() => document.documentElement.dataset['deployed'])
  const toast = (page: Page, words: string) => page.locator('[data-slot="toast"]').filter({ hasText: words })
  const lookForUpdate = (page: Page) =>
    page.evaluate(async () => {
      await (await navigator.serviceWorker.getRegistration())?.update()
    })
  /** A mark that a reload takes away. */
  const mark = (page: Page) => page.evaluate(() => document.body.setAttribute('data-seen', 'yes'))

  test('says so in every tab that is open, waits for a sheet, and reloads them all when asked', async ({
    page,
    context
  }) => {
    const other = await context.newPage()
    await other.goto(server.url + DELTA)
    await mark(page)
    await mark(other)
    await page.locator('main [data-slot="get-button"]:visible').first().click()
    await expect(page.getByRole('dialog', { name: 'Get Delta' })).toBeVisible()

    server.deploy('next')
    await lookForUpdate(page)
    await expect(toast(other, 'AltShelf has been updated')).toBeVisible()
    await expect(toast(page, 'AltShelf has been updated')).toHaveCount(0)
    await page.keyboard.press('Escape')
    await expect(toast(page, 'AltShelf has been updated')).toBeVisible()
    // Left alone it goes on as it was.
    await page.waitForTimeout(1500)
    await expect(page.locator('body')).toHaveAttribute('data-seen', 'yes')
    await expect(other.locator('body')).toHaveAttribute('data-seen', 'yes')
    await page.locator('main [data-slot="get-button"]:visible').first().click()
    await expect(page.getByRole('dialog', { name: 'Get Delta' })).toBeVisible()
    await page.keyboard.press('Escape')

    // The other tab has a sheet open, and keeps it until the reader closes it.
    await other.locator('main [data-slot="get-button"]:visible').first().click()
    await expect(other.getByRole('dialog', { name: 'Get Delta' })).toBeVisible()
    await toast(page, 'AltShelf has been updated').getByRole('button', { name: 'Reload' }).click()

    await expect(page.locator('body:not([data-seen])')).toBeVisible()
    await expect(toast(other, 'AltShelf has been updated')).toHaveCount(0)
    await expect(other.getByRole('dialog', { name: 'Get Delta' })).toBeVisible()
    await other.keyboard.press('Escape')
    await expect(other.locator('body:not([data-seen])')).toBeVisible()
    expect(await deploymentOf(page)).toBe('next')
    expect(await deploymentOf(other)).toBe('next')
    expect(
      await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.waiting ?? 'nobody waits')
    ).toBe('nobody waits')
    await page.waitForTimeout(1500)
    await expect(toast(page, 'AltShelf has been updated')).toHaveCount(0)
  })

  for (const from of ['the network', 'what was kept']) {
    test(`loads the page once when it is asked for, on a page from ${from}`, async ({ page }) => {
      if (from === 'what was kept') {
        server.stall(DELTA)
        await page.goto(server.url + DELTA)
        await expect(page.getByRole('heading', { level: 1, name: 'Delta' })).toBeVisible()
        await page.mouse.wheel(0, 300)
      }
      server.deploy('next')
      await lookForUpdate(page)
      await expect(toast(page, 'AltShelf has been updated')).toBeVisible()
      server.resume()
      const before = server.documents.length
      await toast(page, 'AltShelf has been updated').getByRole('button', { name: 'Reload' }).click()
      await expect.poll(() => deploymentOf(page).catch(() => 'on its way')).toBe('next')
      await page.waitForTimeout(3000)

      // The worker's own requests are no document's: it can be renewing the page that was open.
      expect(server.documents.slice(before)).toEqual([DELTA])
    })
  }

  test('takes away the icons it does not have any more, and keeps its own', async ({ page }) => {
    const held = () =>
      page.evaluate(async () => {
        const keys = await (await caches.open('shell')).keys()
        return keys.map((request) => new URL(request.url).pathname).toSorted()
      })
    await page.evaluate(async () => await (await caches.open('shell')).put('/icons/stores/old.webp', new Response('')))
    expect(await held()).toContain('/icons/stores/old.webp')

    server.deploy('next')
    // A page of the new version, which lets its worker in.
    await page.goto(`${server.url}/about`)
    await expect.poll(held).toEqual(KEPT_PICTURES.toSorted())
  })

  test('is not mentioned on a page that is already of it', async ({ page }) => {
    server.deploy('next')
    await page.goto(`${server.url}/about`)
    await expect
      .poll(() =>
        page.evaluate(async () => {
          const registration = await navigator.serviceWorker.getRegistration()
          return registration?.waiting === null && registration.installing === null
        })
      )
      .toBe(true)
    await mark(page)
    await page.waitForTimeout(2000)

    await expect(toast(page, 'AltShelf has been updated')).toHaveCount(0)
    await expect(page.locator('body')).toHaveAttribute('data-seen', 'yes')
  })

  test('takes the place of a kept page by itself, once a slow answer has come and nothing was touched', async ({
    page
  }) => {
    server.deploy('next')
    server.stall(DELTA)
    await page.goto(server.url + DELTA)
    await expect(page.getByRole('heading', { level: 1, name: 'Delta' })).toBeVisible()
    expect(await deploymentOf(page)).not.toBe('next')

    server.resume()
    await expect.poll(() => deploymentOf(page).catch(() => 'on its way')).toBe('next')
    await expect(page.getByRole('heading', { level: 1, name: 'Delta' })).toBeVisible()
  })

  test('is offered to a reader who has begun to read a kept page, and shown without another wait', async ({ page }) => {
    server.deploy('next')
    server.stall(DELTA)
    await page.goto(server.url + DELTA)
    await expect(page.getByRole('heading', { level: 1, name: 'Delta' })).toBeVisible()
    await page.mouse.wheel(0, 300)
    server.resume()

    await expect(toast(page, 'This page has been updated')).toBeVisible()
    expect(await deploymentOf(page)).not.toBe('next')
    // The network is slow again, and the page that was offered is here.
    server.stall(DELTA)
    await toast(page, 'This page has been updated').getByRole('button', { name: 'Reload' }).click()
    await expect.poll(() => deploymentOf(page).catch(() => 'on its way')).toBe('next')
    // By the browser's own clock, which a busy machine does not hold up: the other way here is the kept page after three
    // seconds of silence, and those are the least it can take.
    const waited = await page.evaluate(() => {
      const [opened] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
      return opened === undefined ? Infinity : opened.responseStart - opened.startTime
    })
    expect(waited).toBeLessThan(3000)
  })

  test('takes the place of a kept page that was opened at a place on it', async ({ page }) => {
    server.deploy('next')
    server.stall(DELTA)
    await page.goto(`${server.url}/about`)
    await page.goto(`${server.url}${DELTA}#main`)
    await expect(page.getByRole('heading', { level: 1, name: 'Delta' })).toBeVisible()
    server.resume()

    // The browser may have moved to the place, which is a touch: then it is offered.
    await expect
      .poll(async () => {
        const isOffered = (await toast(page, 'This page has been updated').count()) > 0
        return isOffered || (await deploymentOf(page).catch(() => 'on its way')) === 'next'
      })
      .toBe(true)
  })

  test('waits for the network when it is asked for without one', async ({ page, context }) => {
    server.deploy('next')
    await lookForUpdate(page)
    await expect(toast(page, 'AltShelf has been updated')).toBeVisible()
    await mark(page)
    await context.setOffline(true)
    await toast(page, 'AltShelf has been updated').getByRole('button', { name: 'Reload' }).click()
    await expect(toast(page, 'Reloads when you’re back online')).toBeVisible()
    await page.waitForTimeout(1500)
    await expect(page.locator('body')).toHaveAttribute('data-seen', 'yes')

    await context.setOffline(false)
    await expect(page.locator('body:not([data-seen])')).toBeVisible()
    expect(await deploymentOf(page)).toBe('next')
  })

  test('takes the place of a page that was kept, when the network is back', async ({ page, context }) => {
    server.deploy('next')
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByText('Showing what you saw last')).toBeVisible()
    expect(await deploymentOf(page)).not.toBe('next')

    await context.setOffline(false)
    await expect.poll(() => deploymentOf(page).catch(() => 'on its way')).toBe('next')
  })

  test('takes the place of a kept page though the network was back before anything came through it', async ({
    page,
    context
  }) => {
    server.deploy('next')
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByText('Showing what you saw last')).toBeVisible()

    server.hangUp(DELTA)
    const before = server.asked.length
    await context.setOffline(false)
    await expect.poll(() => server.asked.slice(before)).toContain(DELTA)
    expect(await deploymentOf(page)).not.toBe('next')

    server.resume()
    await expect.poll(() => deploymentOf(page).catch(() => 'on its way')).toBe('next')
  })

  for (const [what, how] of [
    ['broke off in the middle', 'breakOff'],
    ['was that the site is failing', 'refuse']
  ] as const) {
    test(`takes the place of a kept page though the first answer ${what}`, async ({ page, context }) => {
      server.deploy('next')
      await context.setOffline(true)
      await page.reload()
      await expect(page.getByText('Showing what you saw last')).toBeVisible()

      server[how](DELTA)
      const before = server.asked.length
      await context.setOffline(false)
      await expect.poll(() => server.asked.slice(before)).toContain(DELTA)
      server.resume()

      await expect.poll(() => deploymentOf(page).catch(() => 'on its way')).toBe('next')
    })
  }

  test('leaves the kept page there while a script of its own cannot be had, and comes with it', async ({
    page,
    context
  }) => {
    const script = '/_next/static/chunks/of-the-next.js'
    server.deploy('next', { script })
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByText('Showing what you saw last')).toBeVisible()

    server.hangUp(script)
    await context.setOffline(false)
    // Twice: the page has heard that the first was no answer.
    await expect.poll(() => server.asked.filter((address) => address.startsWith(script)).length).toBeGreaterThan(1)
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByRole('heading', { level: 1, name: 'Delta' })).toBeVisible()
    expect(await deploymentOf(page)).not.toBe('next')

    server.resume()
    await context.setOffline(false)
    await expect.poll(() => deploymentOf(page).catch(() => 'on its way')).toBe('next')
  })

  test('takes the place of a kept page though the browser stopped the worker while it asked', async ({
    page,
    context
  }) => {
    await page.clock.install()
    server.deploy('next')
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByText('Showing what you saw last')).toBeVisible()

    server.stall(DELTA)
    const before = server.asked.length
    await context.setOffline(false)
    await expect.poll(() => server.asked.slice(before)).toContain(DELTA)
    const debug = await context.newCDPSession(page)
    await debug.send('ServiceWorker.enable')
    const isStopped = new Promise<void>((resolve) => {
      debug.on('ServiceWorker.workerVersionUpdated', (update) => {
        if (update.versions.some((one) => one.status === 'activated' && one.runningStatus === 'stopped')) {
          resolve()
        }
      })
    })
    await debug.send('ServiceWorker.stopAllWorkers')
    await isStopped
    server.resume()

    // As long as the page waits for a worker that says nothing.
    await page.clock.fastForward(30_000)
    await expect.poll(() => deploymentOf(page).catch(() => 'on its way')).toBe('next')
  })

  test('leaves a kept page alone that is still the same', async ({ page, context }) => {
    await context.setOffline(true)
    await page.reload()
    await expect(page.getByText('Showing what you saw last')).toBeVisible()
    await mark(page)
    await context.setOffline(false)
    await expect(page.getByText('Showing what you saw last')).toHaveCount(0)
    await page.waitForTimeout(1500)

    await expect(page.locator('body')).toHaveAttribute('data-seen', 'yes')
    await expect(toast(page, 'This page has been updated')).toHaveCount(0)
  })
})
