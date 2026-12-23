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

const pages = globSync(['app/**/page.tsx'], { cwd: web }).map((file) => {
  const source = readFileSync(join(web, file), 'utf8')

  return {
    file,
    source,
    mode: /^export const dynamic = '([a-z-]+)'$/m.exec(source)?.[1],
    /** An address the page answers: its folders, with a word in place of each parameter. */
    address: file.slice(PAGES.length, -'/page.tsx'.length).replaceAll(/\[\w+\]/g, 'example') || '/'
  }
})

const headersFor = async (address: string) =>
  (await unstable_getResponseFromNextConfig({ url: `https://altshelf.app${address}`, nextConfig })).headers

describe('every page under [store] is cached until the next deployment', () => {
  it('finds the pages it guards', () => {
    expect(pages.length).toBeGreaterThan(10)
  })

  it.each(pages)('$file is kept by its path or by its query', (page) => {
    const readsQuery = /searchParams|<AppList/.test(page.source)

    expect(page.mode).toBe(readsQuery ? 'force-dynamic' : 'error')
  })

  it.each(pages.filter((page) => page.mode === 'force-dynamic'))(
    '$address is kept by the edge, in both languages',
    async (page) => {
      for (const address of [page.address, `/de${page.address}`, `${page.address}?q=delta`]) {
        const headers = await headersFor(address)

        expect(headers.get('vercel-cdn-cache-control'), address).toBe('max-age=31536000')
        expect(headers.get('cache-control'), address).toBe('public, max-age=0, must-revalidate')
      }
    }
  )

  it('says nothing about an address that is not one of those pages', async () => {
    // The API names its own, and `/api/health` must never be kept.
    for (const address of ['/api/health', '/api/v1/search', '/sources/stix', '/apps/com.rileytestut.Delta']) {
      expect((await headersFor(address)).get('vercel-cdn-cache-control'), address).toBeNull()
    }
  })
})
