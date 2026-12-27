import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import sitemap from '@/app/sitemaps/sitemap'
import { routing } from '@/i18n/routing'
import { offlinePathFor } from '@/lib/offline-paths'
import { KEPT_PICTURES, STORE_PICTURES } from '@/lib/shell-pictures'
import nextConfig from '../../next.config.ts'
import { resetHub } from '../helpers/hub.ts'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

/**
 * What the service worker is told, read from what it hands Serwist. What it then does is `pwa.spec.ts`'s, in a browser.
 */
interface Plugin {
  handlerDidError?: (param: { request: { destination: string; url: string } }) => Promise<Response | undefined>
}

interface Options {
  precacheEntries?: unknown
  skipWaiting: boolean
  clientsClaim: boolean
  navigationPreload: boolean
  runtimeCaching: { handler: { plugins?: Plugin[] } }[]
}

const given: Options[] = []

vi.mock('serwist', async (importOriginal) => ({
  ...(await importOriginal<typeof import('serwist')>()),
  Serwist: class {
    constructor(options: Options) {
      given.push(options)
    }
    addEventListeners() {}
  }
}))

const worker = async (): Promise<Options> => {
  await import('@/app/sw')
  const options = given.at(-1)
  if (options === undefined) {
    throw new Error('app/sw.ts made no Serwist')
  }
  return options
}

afterEach(() => {
  vi.unstubAllGlobals()
  resetHub()
})

describe('the offline page', () => {
  it('is at the address each language has', () => {
    for (const locale of routing.locales) {
      expect(offlinePathFor('/', locale)).toBe(locale === routing.defaultLocale ? '/offline' : `/${locale}/offline`)
    }
  })

  it('is not in Serwist’s precache, which has all of its list fetched, and so every language', async () => {
    expect((await worker()).precacheEntries).toBeUndefined()
  })

  /** Every language is kept, and the reader's own was told: by its name, or not at all. */
  const keptFor = (language?: string, put = vi.fn()) => ({
    match: async (key: string) => {
      const path = new URL(key, 'https://altshelf.app').pathname
      return path === '/language' ? language && new Response(language) : new Response(path)
    },
    open: async () => ({ put })
  })

  /** From every strategy that has one to give: the pages that are kept, and the documents that never are. */
  const standIn = async (path: string, destination = 'document') => {
    const plugins = (await worker()).runtimeCaching.flatMap((route) => route.handler.plugins ?? [])
    const given = plugins.flatMap((plugin) => plugin.handlerDidError ?? [])
    expect(given).toHaveLength(2)
    const pages = await Promise.all(
      given.map((give) => give({ request: { destination, url: `https://altshelf.app${path}` } }))
    )
    const paths = await Promise.all(pages.map((page) => page?.text()))
    expect(new Set(paths).size).toBe(1)
    return paths[0]
  }

  it('stands in for a document that cannot be had, in the language of its address', async () => {
    vi.stubGlobal('caches', keptFor())
    expect(await standIn('/sources/stix/news')).toBe('/offline')
    expect(await standIn('/')).toBe('/offline')
    expect(await standIn('/de/sources/stix/news')).toBe('/de/offline')
    expect(await standIn('/de')).toBe('/de/offline')
    // An app may be called something that begins like a language.
    expect(await standIn('/demo')).toBe('/offline')
    expect(await standIn('/apps', 'image')).toBeUndefined()
    expect(await standIn('/apps', '')).toBeUndefined()
  })

  it('is in the reader’s language at an address that names none', async () => {
    const put = vi.fn()
    vi.stubGlobal('caches', keptFor('de', put))
    expect(await standIn('/')).toBe('/de/offline')
    expect(put).not.toHaveBeenCalled()
    // Where the link to English leads: they have just chosen it.
    expect(await standIn('/en-GB/apps')).toBe('/offline')
    expect(put).toHaveBeenCalled()

    vi.stubGlobal('caches', keptFor('en-GB'))
    expect(await standIn('/')).toBe('/offline')
    expect(await standIn('/de')).toBe('/de/offline')
  })

  it('is no page to find: the sitemap leaves it out', async () => {
    expect((await sitemap({ id: Promise.resolve('pages') })).filter((entry) => entry.url.includes('offline'))).toEqual(
      []
    )
  })
})

describe('the pictures every page draws', () => {
  it('are kept from the start, and each of them is there', () => {
    const pictures = [...new Set(Object.values(STORE_PICTURES)), '/icons/icon-192.png']

    expect(KEPT_PICTURES.toSorted()).toEqual(pictures.toSorted())
    for (const picture of KEPT_PICTURES) {
      expect(existsSync(join(import.meta.dirname, '../../public', picture)), picture).toBe(true)
    }
  })
})

describe('the worker', () => {
  it('waits to be let in, and then has every page that is open', async () => {
    expect(await worker()).toMatchObject({ skipWaiting: false, clientsClaim: true, navigationPreload: true })
  })

  it('does not take Serwist’s own list of caches, which keeps the API and other origins’ files', () => {
    expect(readFileSync(join(import.meta.dirname, '../../app/sw.ts'), 'utf8')).not.toContain('defaultCache')
  })

  it('is built by Node, with the bundler left out of Next’s', () => {
    expect(nextConfig.serverExternalPackages).toEqual(expect.arrayContaining(['esbuild', '@takumi-rs/core']))
  })
})
