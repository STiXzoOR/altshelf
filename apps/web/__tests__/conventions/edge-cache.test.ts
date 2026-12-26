import { shouldServeStreamingMetadata } from 'next/dist/server/lib/streaming-metadata'
import { unstable_getResponseFromNextConfig } from 'next/experimental/testing/server'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'
import nextConfig from '../../next.config.ts'

/**
 * Every page is served from the edge until the next deployment (ADR 0048).
 *
 * There are two ways, and every page says which is its own. A page its path describes is rendered the first time it is
 * asked for and kept: `dynamic = 'error'`, which also fails the render that reads a request. A page that reads the query
 * is rendered per request, `dynamic = 'force-dynamic'`, and `next.config.ts` has the edge keep it by its full address. A
 * page that said neither would be rendered for every reader, and nothing would look wrong but the bill.
 */
const web = join(import.meta.dirname, '../..')
const PAGES = 'app/[locale]/[store]/(hub)'

// Not the crawlers' copies, which are these same pages: `crawled-pages.test.ts` holds each to its own.
const pages = globSync(['app/**/page.tsx', '!**/crawled/**'], { cwd: web }).map((file) => {
  const source = readFileSync(join(web, file), 'utf8')

  return {
    file,
    source,
    mode: /^export const dynamic = '([a-z-]+)'$/m.exec(source)?.[1],
    /** An address the page answers: its folders, with a word in place of each parameter. */
    address: file.slice(PAGES.length, -'/page.tsx'.length).replaceAll(/\[\w+\]/g, 'example') || '/'
  }
})

const BROWSER = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/26.0 Safari/605.1.15'

/** What a browser sends for a document, unless told otherwise. */
const headersFor = async (address: string, headers: Record<string, string> = { 'user-agent': BROWSER }) =>
  (await unstable_getResponseFromNextConfig({ url: `https://altshelf.app${address}`, nextConfig, headers })).headers

const queryPages = pages.filter((page) => page.mode === 'force-dynamic')

describe('every page under [store] is cached until the next deployment', () => {
  it('finds the pages it guards', () => {
    expect(pages.length).toBeGreaterThan(10)
  })

  it.each(pages)('$file is kept by its path or by its query', (page) => {
    const readsQuery = /searchParams|<AppList/.test(page.source)

    expect(page.mode).toBe(readsQuery ? 'force-dynamic' : 'error')
  })

  it.each(queryPages)('$address is kept by the edge, in both languages', async (page) => {
    for (const address of [page.address, `/de${page.address}`, `${page.address}?q=delta`]) {
      const headers = await headersFor(address)

      expect(headers.get('vercel-cdn-cache-control'), address).toBe('max-age=31536000')
      expect(headers.get('cache-control'), address).toBe('public, max-age=0, must-revalidate')
    }
  })

  // The router's requests, and the documents whose metadata Next would stream whatever the config says.
  it.each([
    ['a navigation', { 'user-agent': BROWSER, rsc: '1' }],
    ['a prefetch', { 'user-agent': BROWSER, rsc: '1', 'next-router-prefetch': '1' }],
    ['a document for nobody in particular', {}],
    ['a document for an endless user agent', { 'user-agent': 'x'.repeat(1025) }]
  ])('an answer that can carry an error inside a 200 is kept for a minute: %s', async (_name, headers) => {
    expect(queryPages).toHaveLength(3)

    for (const address of queryPages.flatMap((page) => [page.address, `/de${page.address}`])) {
      expect((await headersFor(address, headers)).get('vercel-cdn-cache-control'), address).toBe('max-age=60')
    }
  })

  it('a document waits for its metadata, so an error in it is a 500 the edge does not keep', () => {
    // Next streams metadata under a boundary of its own, after the 200 has gone out, and the year would keep the error.
    expect(shouldServeStreamingMetadata(BROWSER, nextConfig.htmlLimitedBots?.source)).toBe(false)
  })

  it('says nothing about an address that is not one of those pages', async () => {
    // The API names its own, and `/api/health` must never be kept.
    for (const address of [
      '/api/health',
      '/api/v1/search',
      '/sources/stix',
      '/apps/com.rileytestut.Delta',
      // A category's order and page are in its path, so whatever is made up behind a `?` is the same copy.
      '/categories/utilities?page=9999',
      '/categories/utilities/recent/2'
    ]) {
      expect((await headersFor(address)).get('vercel-cdn-cache-control'), address).toBeNull()
    }
  })
})
