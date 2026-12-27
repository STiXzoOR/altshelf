import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OFFLINE_CACHE, OfflinePages } from '@/lib/worker/offline-pages'

/**
 * Which offline page a worker has, and which one it gives. That one is fetched and not six is `pwa.spec.ts`'s, in a
 * browser.
 */
const at = (path: string) => `https://altshelf.app${path}`

interface MatchOptions extends CacheQueryOptions {
  cacheName: string
}

let held: Map<string, string>

beforeEach(() => {
  held = new Map()
  const match = async (key: string | Request) => {
    const page = held.get(typeof key === 'string' ? key : key.url)
    return page === undefined ? undefined : new Response(page)
  }
  vi.stubGlobal('location', new URL(at('/serwist/sw.js')))
  vi.stubGlobal('caches', {
    match: async (key: string, options: MatchOptions) =>
      options.cacheName === OFFLINE_CACHE ? await match(key) : undefined,
    open: async (name: string) => {
      expect(name).toBe(OFFLINE_CACHE)
      return {
        match,
        keys: async () => [...held.keys()].map((key) => new Request(key)),
        delete: async (request: Request) => held.delete(request.url)
      }
    }
  })
})
afterEach(() => {
  vi.unstubAllGlobals()
})

const event = new Event('install') as ExtendableEvent

/** Of one version of the site, with a network that has every page unless it is said to answer something else. */
function pagesOf(revision: string, status = 200) {
  const pages: OfflinePages = new OfflinePages({
    revision,
    keepPage: async (address) => {
      if (status === 200) {
        held.set(pages.keyOf(address), `${new URL(address).pathname} of ${revision}`)
      }
      return new Response(null, { status })
    }
  })
  return pages
}

const given = async (page: Promise<Response | undefined>) => await (await page)?.text()

describe('the offline page', () => {
  it('is given in the language of the address, or else in the reader’s own', async () => {
    const pages = pagesOf('new')
    await pages.keep('/offline', event)
    await pages.keep('/de/offline', event)

    expect(await given(pages.find(at('/de/sources'), 'en-GB'))).toBe('/de/offline of new')
    expect(await given(pages.find(at('/sources'), 'de'))).toBe('/de/offline of new')
    expect(await given(pages.find(at('/fr/sources'), 'de'))).toBe('/de/offline of new')
    expect(await given(pages.find(at('/sources'), undefined))).toBe('/offline of new')
  })

  it('is given in any language it is kept in, before the browser’s own error', async () => {
    const pages = pagesOf('new')
    expect(await pages.find(at('/sources'), 'en-GB')).toBeUndefined()
    await pages.keep('/el/offline', event)

    expect(await given(pages.find(at('/sources'), 'en-GB'))).toBe('/el/offline of new')
  })

  it('stops an installation that cannot have it', async () => {
    await expect(pagesOf('new', 500).keep('/offline', event)).rejects.toThrow('/offline')
  })

  it('is each version’s own, while a new worker waits, and the old one goes when it takes over', async () => {
    const old = pagesOf('old')
    const next = pagesOf('new')
    await old.keep('/offline', event)
    await next.keep('/offline', event)
    expect(await given(old.find(at('/'), undefined))).toBe('/offline of old')
    expect(await given(next.find(at('/'), undefined))).toBe('/offline of new')

    await next.dropOld()
    expect([...held.values()]).toEqual(['/offline of new'])
  })
})
