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
