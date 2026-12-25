import type { MetadataRoute } from 'next'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { afterEach, describe, expect, it, vi } from 'vitest'
import robots from '@/app/robots'
import { GET } from '@/app/sitemap.xml/route'
import sitemap, { generateSitemaps } from '@/app/sitemaps/sitemap'
import { resetHub, stubHub } from '../helpers/hub.ts'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

afterEach(() => {
  resetHub()
})

const SITE = 'https://altshelf.app'

const file = (id: string): Promise<MetadataRoute.Sitemap> => sitemap({ id: Promise.resolve(id) })
const addresses = async (id: string): Promise<string[]> => (await file(id)).map((entry) => entry.url)

const web = join(import.meta.dirname, '../..')
const PAGES = 'app/[locale]/[store]/(hub)/'

/** The pages with an address of their own, which nothing in the catalogue decides: what the first file has to name. */
const fixed = globSync(['app/**/page.tsx'], { cwd: web })
  .map((path) => ({ address: `/${path.slice(PAGES.length)}`.replace(/\/page\.tsx$/, ''), path }))
  .filter((page) => !page.address.includes('['))
  .filter((page) => !/robots: \{ index: false|^ {2}redirect\(/m.test(readFileSync(join(web, page.path), 'utf8')))
  .map((page) => page.address)

describe('the first file of the sitemap', () => {
  it('lists every page of the site’s own that may be found, and the lists Games and Today lead to', async () => {
    const urls = await addresses('pages')

    expect(fixed.length).toBeGreaterThanOrEqual(8)
    expect(urls).toEqual(expect.arrayContaining(fixed.map((address) => `${SITE}${address}`)))
    expect(urls).toContain(`${SITE}/games/sources`)
    expect(urls).toContain(`${SITE}/catalogue`)
  })

  it('lists the categories the site leads to, and not Games a second time', async () => {
    const urls = await addresses('pages')

    expect(urls).toContain(`${SITE}/categories/utilities`)
    expect(urls).not.toContain(`${SITE}/categories/games`)
    // Too few apps for the sidebar to name it.
    expect(urls).not.toContain(`${SITE}/categories/lifestyle`)
  })

  it('lists every source, however many pages the directory has, with the day it last changed', async () => {
    const many = Array.from({ length: 60 }, (_, index) => ({ id: `source-${index}`, changed: '2026-08-20' }))
    stubHub({ sourceChanges: () => Promise.resolve(many), sourceNewsChanges: () => Promise.resolve([]) })
    const sources = (await file('pages')).filter((entry) => entry.url.startsWith(`${SITE}/sources/`))

    expect(sources).toHaveLength(60)
    expect(sources[59]).toEqual({ url: `${SITE}/sources/source-59`, lastModified: '2026-08-20' })
  })

  it('lists the news of each source that has some, with the day of its newest story', async () => {
    stubHub({ sourceNewsChanges: () => Promise.resolve([{ id: 'stix', changed: '2026-08-20' }, { id: 'fringe' }]) })
    const news = (await file('pages')).filter((entry) => /\/sources\/[^/]+\/news$/.test(entry.url))

    expect(news).toEqual([
      { url: `${SITE}/sources/stix/news`, lastModified: '2026-08-20' },
      { url: `${SITE}/sources/fringe/news` }
    ])
  })

  it('lists every story at the address its page gives as its own, with its day', async () => {
    stubHub({
      storyChanges: () =>
        Promise.resolve([
          { slug: 'stix', id: 'v1/2 beta', changed: '2026-08-20' },
          { slug: 'stix', id: 'two' }
        ])
    })
    const stories = (await file('pages')).filter((entry) => entry.url.startsWith(`${SITE}/news/`))

    expect(stories).toEqual([
      { url: `${SITE}/news/stix/v1%2F2%20beta`, lastModified: '2026-08-20' },
      { url: `${SITE}/news/stix/two` }
    ])
  })

  it('still answers with the site’s own pages when the catalogue cannot be read', async () => {
    stubHub({ sourceChanges: () => Promise.reject(new Error('the catalogue is gone')) })

    expect(await addresses('pages')).toContain(SITE)
  })
})

describe('the files of apps', () => {
  it('list each app at the address its page gives as its own, and date the ones that have a date', async () => {
    stubHub({
      appChanges: () => Promise.resolve([{ id: 'com.a', changed: '2026-09-01' }, { id: 'com.Feedback Assistant+&' }])
    })

    expect(await file('apps-1')).toEqual([
      { url: `${SITE}/apps/com.a`, lastModified: '2026-09-01' },
      { url: `${SITE}/apps/com.Feedback%20Assistant%2B%26` }
    ])
  })

  it('are as many as it takes to stay under what one file may hold, and each reads its own part alone', async () => {
    const appChanges = vi.fn(() => Promise.resolve([]))
    stubHub({ stats: () => Promise.resolve({ sources: 1, apps: 90_000, lastIndexedAt: null }), appChanges })
    const files = await generateSitemaps()

    expect(files).toEqual([{ id: 'pages' }, { id: 'apps-1' }, { id: 'apps-2' }, { id: 'apps-3' }])
    expect(appChanges).not.toHaveBeenCalled()

    for (const each of files) {
      await file(each.id)
    }
    expect(appChanges.mock.calls).toEqual([
      [{ limit: 40_000, offset: 0 }],
      [{ limit: 40_000, offset: 40_000 }],
      [{ limit: 40_000, offset: 80_000 }]
    ])
  })

  it('are left out when the catalogue cannot be counted', async () => {
    stubHub({ stats: () => Promise.reject(new Error('the catalogue is gone')) })

    expect(await generateSitemaps()).toEqual([{ id: 'pages' }])
  })
})

describe('the languages in the sitemap', () => {
  it('are named on every page of the site’s own, and each has an entry that names them all', async () => {
    const entries = (await file('pages')).filter((entry) => entry.url.endsWith('/guide'))
    const languages = {
      'en-GB': `${SITE}/guide`,
      de: `${SITE}/de/guide`,
      el: `${SITE}/el/guide`,
      es: `${SITE}/es/guide`,
      fr: `${SITE}/fr/guide`,
      'pt-BR': `${SITE}/pt-BR/guide`,
      // The address that sends a reader to their own language.
      'x-default': `${SITE}/guide`
    }

    expect(entries).toEqual(
      ['/guide', '/de/guide', '/el/guide', '/es/guide', '/fr/guide', '/pt-BR/guide'].map((path) => ({
        url: `${SITE}${path}`,
        alternates: { languages }
      }))
    )
    expect(await addresses('pages')).toEqual(
      expect.arrayContaining([SITE, `${SITE}/el`, `${SITE}/fr/categories/utilities`, `${SITE}/pt-BR/games/sources`])
    )
  })

  it('are not named for a publisher’s words, which have the English address alone', async () => {
    stubHub({ appChanges: () => Promise.resolve([{ id: 'com.a' }]) })
    const publishers = (await file('pages')).filter((entry) => /\/(?:sources|news)\/./.test(entry.url))

    expect(publishers.length).toBeGreaterThan(0)
    for (const entry of [...publishers, ...(await file('apps-1'))]) {
      expect(entry.url).toMatch(/^https:\/\/altshelf\.app\/(?:apps|sources|news)\//)
      expect(entry).not.toHaveProperty('alternates')
    }
  })
})

describe('the address of the sitemap', () => {
  it('is the one it always had, and leads to every file', async () => {
    const answer = await GET()
    const xml = await answer.text()

    expect(answer.headers.get('content-type')).toBe('application/xml')
    expect(xml).toMatch(/^<\?xml version="1.0" encoding="UTF-8"\?>\n<sitemapindex xmlns="http:\/\/www.sitemaps.org/)
    expect([...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1])).toEqual([
      `${SITE}/sitemap-pages.xml`,
      `${SITE}/sitemap-apps-1.xml`
    ])
  })
})

describe('robots', () => {
  it('disallows the API', () => {
    expect(robots().rules).toContainEqual(expect.objectContaining({ disallow: '/api/' }))
  })

  it('points at the sitemap', () => {
    expect(robots().sitemap).toBe('https://altshelf.app/sitemap.xml')
  })
})
