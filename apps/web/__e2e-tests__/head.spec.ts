import { expect, test } from '@playwright/test'

/**
 * What a browser tab, a Home Screen and an installer read from the head.
 *
 * Next writes these tags from files and exports whose names it recognises, so a renamed file takes its tag away and
 * nothing fails but this.
 */
test('the head carries the icons, the colour of the bars and the whole screen', async ({ page }) => {
  await page.goto('/')

  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveCount(1)
  // Next adds a hash of the file as a query.
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute('href', /^\/apple-icon\.png(\?|$)/)
  await expect(page.locator('meta[name="theme-color"][media="(prefers-color-scheme: dark)"]')).toHaveAttribute(
    'content',
    '#000000'
  )
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute('content', /viewport-fit=cover/)
})

test('the head says in the old words too that the site is an app, on which iOS shows its launch screen', async ({
  request
}) => {
  // From the text: iOS reads it as the document came. In both languages, and once.
  for (const path of ['/', '/de', '/apps/com.rileytestut.Delta', '/sources/stix']) {
    const html = await (await request.get(path)).text()
    const head = html.slice(0, html.indexOf('</head>'))

    expect(head.match(/<meta name="apple-mobile-web-app-capable" content="yes"/g), path).toHaveLength(1)
  }
})

test('every icon the manifest lists is there', async ({ request }) => {
  const manifest = await request.get('/manifest.webmanifest')
  expect(manifest.status()).toBe(200)

  const body: { icons: { src: string }[] } = await manifest.json()
  expect(body.icons.map((icon) => icon.src)).toEqual([
    '/icons/icon-192.png',
    '/icons/icon-512.png',
    '/icons/maskable-512.png'
  ])

  for (const icon of body.icons) {
    const response = await request.get(icon.src)
    expect(response.status(), icon.src).toBe(200)
    expect(response.headers()['content-type'], icon.src).toBe('image/png')
  }
})

/** One page of each type, which is one share image of each kind. */
const SHARED = [
  '/',
  '/apps',
  '/search',
  '/apps/com.rileytestut.Delta',
  '/apps/com.rileytestut.Delta/versions',
  '/categories/utilities',
  '/catalogue',
  '/games',
  '/games/emulators',
  '/sources',
  '/sources/stix',
  '/sources/stix/apps',
  '/sources/stix/news',
  '/sources/stix/apps/com.rileytestut.Delta',
  '/sources/stix/apps/com.rileytestut.Delta/versions',
  '/news',
  '/news/stix/delta-1-7',
  '/guide',
  '/status',
  '/about'
]

/** Where the site lives, whatever machine built it. */
const SITE = 'https://altshelf.app'

/** Past this some chats show no picture. */
const LARGEST = 300_000

for (const path of SHARED.flatMap((shared) => [shared, `/de${shared === '/' ? '' : shared}`])) {
  test(`a link to ${path} is shared with a picture of its own`, async ({ request }) => {
    const html = await (await request.get(path)).text()
    // From the text and not from a browser: a crawler runs no script, and what arrives later is not there for it.
    const contentOf = (name: string): string =>
      new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`).exec(html)?.[1] ?? ''

    const image = contentOf('og:image')
    expect(image).toBe(`${SITE}${path === '/' ? '' : path}/opengraph-image`)
    expect(html.match(/<meta property="og:image"/g)).toHaveLength(1)
    expect(contentOf('og:image:width')).toBe('1200')
    expect(contentOf('og:image:height')).toBe('630')
    expect(contentOf('og:image:alt')).not.toBe('')
    expect(contentOf('og:title')).not.toBe('')
    expect(contentOf('og:description')).not.toBe('')
    expect(contentOf('og:site_name')).toBe('AltShelf')
    expect(contentOf('og:url')).toMatch(new RegExp(`^${SITE}`))
    expect(contentOf('twitter:card')).toBe('summary_large_image')
    expect(contentOf('twitter:image')).toBe(image)

    const picture = await request.get(new URL(image).pathname)
    const bytes = await picture.body()
    expect(picture.status()).toBe(200)
    expect(picture.headers()['content-type']).toBe('image/png')
    expect(bytes.subarray(1, 4).toString()).toBe('PNG')
    expect(bytes.length).toBeLessThan(LARGEST)
    expect(picture.headers()['cache-control']).toMatch(/^public, s-maxage=(?:60|31536000)\b/)
    expect(picture.headers()['set-cookie']).toBeUndefined()
  })
}

test('a share image is the same whatever store the one who asks has chosen', async ({ request }) => {
  const ask = async (headers: Record<string, string>) =>
    (await (await request.get('/games/opengraph-image', { headers })).body()).toString('base64')

  expect(await ask({ cookie: 'altshelf-store=pal' })).toBe(await ask({}))
})

test('a share image is in the language of its page', async ({ request }) => {
  const [english, german] = await Promise.all(
    ['/opengraph-image', '/de/opengraph-image'].map(async (address) => (await request.get(address)).body())
  )

  expect(german?.equals(english ?? Buffer.alloc(0))).toBe(false)
})

test('a page that is not there has no share image either', async ({ request }) => {
  const response = await request.get('/apps/com.example.nobody/opengraph-image')

  expect(response.status()).toBe(404)
  expect(response.headers()['cache-control'] ?? '').not.toMatch(/s-maxage=31536000/)
})

test('a page that is not there is shared with no picture, and says no store', async ({ request }) => {
  for (const address of ['/apps/com.example.nobody', '/de/sources/nobody', '/nowhere/at/all']) {
    const response = await request.get(address)
    const html = await response.text()

    expect(response.status(), address).toBe(404)
    expect(html, address).not.toMatch(/<meta (?:property|name)="(?:og|twitter):image/)
    expect(html, address).toMatch(/<meta name="robots" content="noindex/)
  }
})

test('the place of an image in the tree is no address for it', async ({ request }) => {
  for (const address of [
    '/en-GB/all/opengraph-image',
    '/en-GB/pal/opengraph-image',
    '/de/all/opengraph-image',
    '/all/opengraph-image'
  ]) {
    expect((await request.get(address)).status(), address).toBe(404)
  }
})

/** What a page says of itself in schema.org's words, from the text, because a crawler may run no script. */
function thingsIn(html: string): Record<string, unknown>[] {
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)]

  return scripts.flatMap((script) => JSON.parse(script[1] ?? '')['@graph'])
}

const canonicalIn = (html: string): string | undefined => /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1]

for (const path of SHARED) {
  test(`${path} says what it is, and which address is its own`, async ({ request }) => {
    const html = await (await request.get(path)).text()

    expect(thingsIn(html).map((thing) => thing['@type'])).toContain(path === '/' ? 'WebSite' : 'BreadcrumbList')
    expect(canonicalIn(html)).toBe(`${SITE}${path === '/' ? '' : path}`)
    expect(html).not.toContain('<meta name="robots"')
  })
}

test('an app is an app, with no rating anybody made up', async ({ request }) => {
  const things = thingsIn(await (await request.get('/apps/com.rileytestut.Delta')).text())
  const app = things.find((thing) => thing['@type'] === 'SoftwareApplication')

  expect(app).toMatchObject({ name: 'Delta', url: `${SITE}/apps/com.rileytestut.Delta` })
  expect(app).not.toHaveProperty('aggregateRating')
})

test('a page of our own words has an address in its language, and a publisher’s the English one', async ({
  request
}) => {
  for (const [path, lang, canonical] of [
    ['/de/apps', 'de', '/de/apps'],
    ['/el', 'el', '/el'],
    ['/pt-BR/categories/utilities', 'pt-BR', '/pt-BR/categories/utilities'],
    ['/fr/apps/com.rileytestut.Delta', 'fr', '/apps/com.rileytestut.Delta'],
    ['/es/sources/stix', 'es', '/sources/stix'],
    ['/el/news/stix/delta-1-7', 'el', '/news/stix/delta-1-7']
  ] as const) {
    const response = await request.get(path)
    const html = await response.text()

    expect(canonicalIn(html), path).toBe(`${SITE}${canonical}`)
    expect(html, path).toContain(` lang="${lang}"`)
    // The sitemap announces the languages, for the pages that have them.
    expect(response.headers()['link'] ?? '', path).not.toMatch(/hreflang/i)
  }
})

test('the sitemap names every language of our pages, and one address of a publisher’s', async ({ request }) => {
  const xml = await (await request.get('/sitemap-pages.xml')).text()

  for (const lang of ['en-GB', 'de', 'el', 'es', 'fr', 'pt-BR', 'x-default']) {
    expect(xml).toContain(`hreflang="${lang}"`)
  }
  expect(xml).toContain(`<loc>${SITE}/el/guide</loc>`)
  expect(xml).not.toMatch(/<loc>[^<]*\/(?:de|el|es|fr|pt-BR)\/(?:sources|news)\/[^<]/)
})

test('what nobody should find by searching says so, and gives no address', async ({ request }) => {
  for (const path of [
    '/apps?q=delta',
    '/sources/stix/apps?q=delta',
    '/offline',
    '/apps/com.example.nobody',
    '/no/where'
  ]) {
    const html = await (await request.get(path)).text()

    expect(html, path).toMatch(/<meta name="robots" content="noindex/)
    expect(canonicalIn(html), path).toBeUndefined()
  }
})

/** An address a rule about addresses may trip over: it is escaped, ends like a file, or has more than words and dots. */
const ODD = /%|\.(?:ico|png|jpe?g|gif|svg|webp|avif|css|m?js|map|json|txt|xml|webmanifest|woff2?|ttf)$|[^\w./:-]/i

test('the sitemap leads to every file of it, and the files to pages that are there', async ({ request }) => {
  const index = await request.get('/sitemap.xml')
  expect(index.headers()['content-type']).toMatch(/^application\/xml/)
  const locations = (xml: string): string[] => [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1] ?? '')
  const files = locations(await index.text())
  const unusual: string[] = []
  expect(files.length).toBeGreaterThanOrEqual(2)

  for (const file of files) {
    const answer = await request.get(new URL(file).pathname)
    const pages = locations(await answer.text())
    expect(answer.status(), file).toBe(200)
    expect(pages.length, file).toBeGreaterThan(0)
    const odd = pages.filter((page) => ODD.test(page))
    unusual.push(...odd)
    for (const page of new Set([...pages.slice(0, 12), ...odd])) {
      const html = await (await request.get(new URL(page).pathname)).text()
      expect(canonicalIn(html), page).toBe(page)
    }
  }
  expect(unusual, 'the catalogue has an app whose id ends like a file').toContain(`${SITE}/apps/in.umango.xml`)
})

test('an app whose id ends like a file has a page, in every store and every language', async ({ request }) => {
  for (const path of ['/apps/in.umango.xml', '/sources/stix/apps/in.umango.xml']) {
    for (const [prefix, cookie] of [
      ['', ''],
      ['', 'altshelf-store=pal'],
      ['/de', 'NEXT_LOCALE=de; altshelf-store=pal'],
      // Sent to the German page by the proxy, which has to know the address for a page too.
      ['', 'NEXT_LOCALE=de']
    ] as const) {
      const response = await request.get(`${prefix}${path}`, { headers: { cookie } })
      const html = await response.text()

      expect(response.status(), `${prefix}${path} ${cookie}`).toBe(200)
      expect(canonicalIn(html)).toBe(`${SITE}${path}`)
      expect(html).toMatch(cookie.includes('NEXT_LOCALE') ? /<html[^>]* lang="de"/ : /<html[^>]* lang="en-GB"/)
    }
  }
})

test('every picture the head and the manifest name is there', async ({ request }) => {
  const html = await (await request.get('/')).text()
  const screens = [...html.matchAll(/<link rel="apple-touch-startup-image" href="([^"]*)"/g)].map(
    (match) => match[1] ?? ''
  )
  const manifest: { shortcuts: { icons: { src: string }[] }[]; screenshots?: { src: string }[] } = await (
    await request.get('/manifest.webmanifest')
  ).json()
  const pictures = [...manifest.shortcuts.flatMap((shortcut) => shortcut.icons), ...(manifest.screenshots ?? [])]

  expect(screens).toHaveLength(58)
  for (const address of [...screens, ...pictures.map((picture) => picture.src)]) {
    const answer = await request.get(address)
    expect(answer.status(), address).toBe(200)
    expect(answer.headers()['content-type'], address).toMatch(/^image\//)
  }
})
