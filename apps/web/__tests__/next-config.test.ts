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
    expect(await load()).toMatchObject({ deploymentId: '29481234567-1' })
  })

  it("is left to Vercel for a preview, which is built there and has Vercel's own", async () => {
    vi.stubEnv('ALTSHELF_DEPLOYMENT_ID', undefined)
    expect((await load()).deploymentId).toBeUndefined()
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

  it('keeps the query', async () => {
    expect(await pageFor('/apps?q=delta', 'pal')).toBe('/en-GB/pal/apps?q=delta')
  })

  it('gives a store typed into the address no page: it is read as the start of one that does not exist', async () => {
    expect(await pageFor('/pal/apps')).toBe('/en-GB/all/pal/apps')
    expect(await pageFor('/de/pal/apps')).toBe('/de/all/pal/apps')
  })

  it.each([
    '/api/v1/apps/com.rileytestut.Delta',
    '/feeds/stix/source.json',
    '/design.md',
    '/brand.css',
    '/favicon.ico',
    '/_next/static/chunk.js',
    '/en-GB/all/apps/com.rileytestut.Delta/opengraph-image-1b4ryn',
    '/de/all/opengraph-image-1b4ryn'
  ])('leaves %s as it is', async (path) => {
    expect(await pageFor(path, 'pal')).toBeUndefined()
  })
})
