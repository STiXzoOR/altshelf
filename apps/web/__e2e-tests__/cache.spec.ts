import { expect, test } from '@playwright/test'

/**
 * What the built site tells the edge (ADR 0048).
 *
 * A build decides whether a page is kept, not the source, so this asks the server that will be deployed. `private` or
 * `no-store` on any of these is a render for every reader.
 */

/** Rendered the first time and kept by the server itself. */
const KEPT_BY_PATH = [
  '/',
  '/de',
  '/about',
  '/guide',
  '/status',
  '/news',
  '/news/stix/delta-1-7',
  '/categories/utilities',
  '/categories/utilities/recent',
  '/de/categories/utilities/name',
  '/catalogue',
  '/de/catalogue/recent',
  '/games',
  '/de/games',
  '/games/emulators',
  '/games/recent',
  '/de/games/sources',
  '/sources/stix',
  '/sources/stix/news',
  '/sources/stix/apps/com.rileytestut.Delta',
  '/sources/stix/apps/com.rileytestut.Delta/versions',
  '/apps/com.rileytestut.Delta',
  '/apps/com.rileytestut.Delta/versions'
]

/** Rendered per address and query, and kept by the edge. */
const KEPT_BY_QUERY = [
  '/apps',
  '/apps?q=delta',
  '/sources',
  '/de/sources?trust=developer',
  '/sources/stix/apps?q=delta'
]

for (const path of KEPT_BY_PATH) {
  test(`${path} is rendered once and kept until the next deployment`, async ({ request }) => {
    await request.get(path)
    const response = await request.get(path)

    expect(response.status()).toBe(200)
    expect(response.headers()['cache-control']).toMatch(/s-maxage=31536000/)
    expect(response.headers()['cache-control']).not.toMatch(/private|no-store/)
    expect(response.headers()['x-nextjs-cache']).toBe('HIT')
  })
}

for (const path of KEPT_BY_QUERY) {
  test(`${path} may be kept by the edge until the next deployment`, async ({ request }) => {
    const response = await request.get(path)

    expect(response.status()).toBe(200)
    expect(response.headers()['vercel-cdn-cache-control']).toBe('max-age=31536000')
    expect(response.headers()['cache-control']).toBe('public, max-age=0, must-revalidate')
  })
}

for (const path of KEPT_BY_QUERY) {
  test(`${path} is kept for a minute when the router asks, because an error would be inside a 200`, async ({
    request
  }) => {
    const response = await request.get(path, { headers: { rsc: '1' } })

    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toContain('text/x-component')
    expect(response.headers()['vercel-cdn-cache-control']).toBe('max-age=60')
  })
}

test('one Today visit makes at most eight page requests besides the document', async ({ page }) => {
  const pages: string[] = []
  page.on('request', (request) => {
    // What the router asks a page with, for a visit and for a prefetch alike.
    if (request.headers()['rsc'] !== undefined) {
      pages.push(request.url())
    }
  })

  await page.goto('/')
  await page.waitForLoadState('networkidle')
  // By script, because a wheel needs the pointer, and a pointer over a link is intent.
  for (const _scroll of [1, 2]) {
    await page.evaluate(() => {
      window.scrollBy(0, window.innerHeight)
    })
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(500)
  }

  expect(pages.length, pages.join('\n')).toBeLessThanOrEqual(8)
})
