import { getRewrittenUrl, unstable_getResponseFromNextConfig } from 'next/experimental/testing/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

const load = async () => {
  vi.resetModules()
  return (await import('../next.config.ts')).default
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe("a deployment's identity", () => {
  it('is the one the deploy workflow gives it, so the build and Vercel agree on which deployment a tab came from', async () => {
    vi.stubEnv('ALTSHELF_DEPLOYMENT_ID', '29481234567-1')
    // In `env` too, because the running site says which one it is (`/api/health`) and has no variable of that name.
    expect(await load()).toMatchObject({
      deploymentId: '29481234567-1',
      env: { ALTSHELF_DEPLOYMENT_ID: '29481234567-1' }
    })
  })

  it("is left to Vercel for a preview, which is built there and has Vercel's own", async () => {
    vi.stubEnv('ALTSHELF_DEPLOYMENT_ID', undefined)
    const config = await load()
    expect(config.deploymentId).toBeUndefined()
    expect(config.env).not.toHaveProperty('ALTSHELF_DEPLOYMENT_ID')
  })
})

/**
 * The store is a hidden part of the path (ADR 0048).
 *
 * The cookie chooses it here, before the edge's cache is asked, so a response depends on its address alone and one
 * reader's store can never be served to another. The address the reader sees is the one on the left.
 */
describe("the page an address means, under the reader's store", () => {
  const pageFor = async (path: string, store?: string) => {
    const url = getRewrittenUrl(
      await unstable_getResponseFromNextConfig({
        url: `https://altshelf.app${path}`,
        nextConfig: await load(),
        ...(store === undefined ? {} : { cookies: { 'altshelf-store': store } })
      })
    )
    return url?.replace('https://altshelf.app', '')
  }

  it('is a file of the sitemap at the root, where a file speaks for the whole site, whatever the store', async () => {
    expect(await pageFor('/sitemap-apps-1.xml', 'pal')).toBe('/sitemaps/sitemap/apps-1.xml')
    expect(await pageFor('/sitemap.xml')).toBeUndefined()
  })

  it('is every store without a cookie', async () => {
    expect(await pageFor('/')).toBe('/en-GB/all')
    expect(await pageFor('/apps')).toBe('/en-GB/all/apps')
    expect(await pageFor('/de')).toBe('/de/all')
    expect(await pageFor('/de/apps')).toBe('/de/all/apps')
  })

  it.each(['pal', 'classic', 'sidestore', 'feather', 'livecontainer'])(
    'is the store the cookie names: %s',
    async (store) => {
      expect(await pageFor('/', store)).toBe(`/en-GB/${store}`)
      expect(await pageFor('/apps', store)).toBe(`/en-GB/${store}/apps`)
      expect(await pageFor('/de', store)).toBe(`/de/${store}`)
      expect(await pageFor('/de/apps', store)).toBe(`/de/${store}/apps`)
    }
  )

  it.each(['nonsense', 'palace', '', '../de/pal'])('is every store for a value nobody wrote: "%s"', async (value) => {
    expect(await pageFor('/apps', value)).toBe('/en-GB/all/apps')
    expect(await pageFor('/de/apps', value)).toBe('/de/all/apps')
  })

  it('keeps a bundle id, which is full of dots', async () => {
    expect(await pageFor('/apps/com.rileytestut.Delta', 'pal')).toBe('/en-GB/pal/apps/com.rileytestut.Delta')
    expect(await pageFor('/sources/stix/apps/com.rileytestut.Delta/versions')).toBe(
      '/en-GB/all/sources/stix/apps/com.rileytestut.Delta/versions'
    )
  })

  // One app has this id. Its page is no file, whatever it ends in.
  it.each(['/apps/in.umango.xml', '/sources/stix/apps/in.umango.xml', '/apps/com.example.js/versions'])(
    'keeps a bundle id that ends like a file: %s',
    async (path) => {
      expect(await pageFor(path)).toBe(`/en-GB/all${path}`)
      expect(await pageFor(path, 'pal')).toBe(`/en-GB/pal${path}`)
      expect(await pageFor(`/de${path}`, 'pal')).toBe(`/de/pal${path}`)
    }
  )

  // A share image is seen by people who chose no store, and one picture for a page is one entry in the edge's cache.
  it.each([
    ['/opengraph-image', '/en-GB/all/opengraph-image'],
    ['/apps/opengraph-image', '/en-GB/all/apps/opengraph-image'],
    ['/apps/com.rileytestut.Delta/opengraph-image', '/en-GB/all/apps/com.rileytestut.Delta/opengraph-image'],
    ['/de/opengraph-image', '/de/all/opengraph-image'],
    ['/de/sources/stix/news/opengraph-image', '/de/all/sources/stix/news/opengraph-image']
  ])('is every store for the share image at %s, whatever the cookie says', async (path, internal) => {
    expect(await pageFor(path)).toBe(internal)
    expect(await pageFor(path, 'pal')).toBe(internal)
  })

  it('keeps the query', async () => {
    expect(await pageFor('/apps?q=delta', 'pal')).toBe('/en-GB/pal/apps?q=delta')
  })

  it('gives a store typed into the address no page: it is read as the start of one that does not exist', async () => {
    expect(await pageFor('/pal/apps')).toBe('/en-GB/all/pal/apps')
    expect(await pageFor('/de/pal/apps')).toBe('/de/all/pal/apps')
    expect(await pageFor('/pal/opengraph-image')).toBe('/en-GB/all/pal/opengraph-image')
    expect(await pageFor('/de/all/opengraph-image')).toBe('/de/all/all/opengraph-image')
  })

  it.each([
    '/api/v1/apps/com.rileytestut.Delta',
    '/feeds/stix/source.json',
    '/design.md',
    '/brand.css',
    '/favicon.ico',
    '/icons/icon-192.png',
    '/sitemap.xml',
    '/apps.json',
    '/_next/static/chunk.js'
  ])('leaves %s as it is', async (path) => {
    expect(await pageFor(path, 'pal')).toBeUndefined()
  })
})

describe('what every answer says to the browser', () => {
  it.each([
    '/',
    '/de/apps',
    '/apps?q=delta',
    '/sources/stix/apps/com.rileytestut.Delta',
    '/submit',
    '/apps/com.rileytestut.Delta/opengraph-image',
    '/api/v1/sources',
    '/manifest.webmanifest',
    '/serwist/sw.js'
  ])('nobody else may frame it, its type is its type, and another site learns the origin alone: %s', async (path) => {
    const response = await unstable_getResponseFromNextConfig({
      url: `https://altshelf.app${path}`,
      nextConfig: await load()
    })

    expect(response.headers.get('content-security-policy')).toBe("frame-ancestors 'self'")
    expect(response.headers.get('x-content-type-options')).toBe('nosniff')
    expect(response.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin')
  })
})
