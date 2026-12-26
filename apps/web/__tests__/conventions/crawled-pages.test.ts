import { getRewrittenUrl, unstable_getResponseFromNextConfig } from 'next/experimental/testing/server'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { describe, expect, it } from 'vitest'
import { isPublishers } from '@/i18n/offered'
import { STORE_COOKIE } from '@/modules/shell/store-cookie'
import nextConfig from '../../next.config.ts'

/**
 * A crawler's copy of a publisher's page is never put into the store that is paid for by the write (ADR 0052).
 *
 * There are 27,000 such pages, crawlers read them all, and nearly nobody else does. A crawler is led to a page of its own
 * under `crawled/`, which is the reader's page rendered per request, and the edge keeps its answer for nothing.
 */
const web = join(import.meta.dirname, '../..')
const PAGES = 'app/[locale]/[store]/(hub)'

const CRAWLERS = [
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.3; +https://openai.com/gptbot)',
  'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
  'Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)',
  'meta-externalagent/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler)',
  'facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)',
  'Mozilla/5.0 (compatible; Baiduspider/2.0; +http://www.baidu.com/search/spider.html)',
  'CCBot/2.0 (https://commoncrawl.org/faq/)'
]
const READERS = [
  'Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) AppleWebKit/605.1.15 Version/27.0 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36'
]

const addressOf = (file: string): string =>
  file.slice(PAGES.length, -'/page.tsx'.length).replaceAll(/\[\w+\]/g, 'com.example')

const kept = globSync([`${PAGES.replaceAll(/[()[\]]/g, String.raw`\$&`)}/**/page.tsx`], { cwd: web })
  .filter((file) => !file.includes('/crawled/') && isPublishers(addressOf(file)))
  .filter((file) => readFileSync(join(web, file), 'utf8').includes("dynamic = 'error'"))

const ask = async (address: string, headers: Record<string, string>) =>
  await unstable_getResponseFromNextConfig({ url: `https://altshelf.app${address}`, nextConfig, headers })

const pathOf = async (address: string, headers: Record<string, string>): Promise<string | undefined> => {
  const url = getRewrittenUrl(await ask(address, headers))
  return url === null ? undefined : new URL(url).pathname
}

describe('a publisher’s page, for a crawler', () => {
  it('is one of these', () => {
    expect(kept.map(addressOf).toSorted()).toEqual([
      '/apps/com.example',
      '/apps/com.example/versions',
      '/news/com.example/com.example',
      '/sources/com.example',
      '/sources/com.example/apps/com.example',
      '/sources/com.example/apps/com.example/versions',
      '/sources/com.example/news'
    ])
  })

  it.each(kept)('%s has a page for crawlers, which is the same one and is not kept', (file) => {
    const theirs = join(web, file.replace(PAGES, `${PAGES}/crawled`))

    expect(existsSync(theirs), theirs).toBe(true)
    const source = readFileSync(theirs, 'utf8')
    const own = file.slice('app/'.length, -'.tsx'.length)
    expect(source).toContain(`export { default, generateMetadata } from '@/app/${own}'`)
    expect(source).toMatch(/^export const dynamic = 'force-dynamic'$/m)
  })

  it.each(CRAWLERS)('is that page for %s, in every language and whatever store it says it has', async (agent) => {
    for (const address of kept.map(addressOf)) {
      const headers = { 'user-agent': agent, cookie: `${STORE_COOKIE}=pal` }

      expect(await pathOf(address, headers), address).toBe(`/en-GB/all/crawled${address}`)
      expect(await pathOf(`/pt-BR${address}`, headers), address).toBe(`/pt-BR/all/crawled${address}`)
    }
  })

  it.each(READERS)('is the kept page for a reader: %s', async (agent) => {
    for (const address of kept.map(addressOf)) {
      expect(await pathOf(address, { 'user-agent': agent }), address).toBe(`/en-GB/all${address}`)
      expect((await ask(address, { 'user-agent': agent })).headers.get('vercel-cdn-cache-control'), address).toBeNull()
    }
  })

  it('is kept by the edge until the next deployment, and the router’s answer for a minute', async () => {
    for (const address of kept.map(addressOf).flatMap((path) => [path, `/de${path}`])) {
      const document = await ask(address, { 'user-agent': CRAWLERS[0]! })
      const update = await ask(address, { 'user-agent': CRAWLERS[0]!, rsc: '1' })

      expect(document.headers.get('vercel-cdn-cache-control'), address).toBe('max-age=31536000')
      expect(document.headers.get('cache-control'), address).toBe('public, max-age=0, must-revalidate')
      expect(update.headers.get('vercel-cdn-cache-control'), address).toBe('max-age=60')
    }
  })
})

describe('everything else, for a crawler', () => {
  it.each(['/', '/apps', '/sources', '/guide', '/categories/utilities', '/sources/stix/apps', '/news'])(
    '%s is the page it is for everybody: there are few of them, or the edge has them already',
    async (address) => {
      const path = await pathOf(address, { 'user-agent': CRAWLERS[0]! })

      expect(path).toBe(`/en-GB/all${address === '/' ? '' : address}`)
    }
  )

  it.each(['/apps/com.a/opengraph-image', '/sources/stix/opengraph-image', '/de/apps/com.a/versions/opengraph-image'])(
    '%s is a picture and no page',
    async (address) => {
      expect(await pathOf(address, { 'user-agent': CRAWLERS[0]! })).not.toContain('crawled')
    }
  )
})
