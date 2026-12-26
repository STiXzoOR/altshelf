import type { Metadata } from 'next'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { NOTHING, resetCatalog, stubCatalog } from '../helpers/catalog.ts'
import { EMPTY, resetHub, stubHub } from '../helpers/hub.ts'

/**
 * What a search engine is told about every page there is.
 *
 * Each page is asked, and none is read as text: a page that shares its title with another, or says nothing of itself,
 * looks the same as any from the inside.
 */
vi.mock('@/data/hub', async () => ({ hub: (await import('../helpers/hub.ts')).currentHub }))
vi.mock('@/data/repository', async () => ({ repository: (await import('../helpers/catalog.ts')).currentRepository }))

const web = join(import.meta.dirname, '../..')
const PAGES = 'app/[locale]/[store]/(hub)/'

/**
 * A page that answers with another page's address has nothing to say, and neither has `[...rest]`, which is every address
 * no page has: it only answers 404 (`head.spec.ts` reads what that says).
 */
const SILENT = new Set(['submit', '[...rest]'])

/** A page nobody should find by searching. */
const HIDDEN = ['offline', 'share']

type Query = Record<string, string>
interface PageProps {
  params: Promise<object>
  searchParams: Promise<Query>
}
type PageModule = { generateMetadata?: (props: PageProps) => Promise<Metadata> }

const modules = import.meta.glob<PageModule>('../../app/**/page.tsx')
// Not the crawlers' copies, which are these same pages: `crawled-pages.test.ts` holds each to its own.
const pages = globSync(['app/**/page.tsx', '!**/crawled/**'], { cwd: web })
  .map((file) => file.slice(PAGES.length).replace(/\/?page\.tsx$/, ''))
  .toSorted()

const SUBJECT = {
  locale: 'en-GB',
  store: 'all',
  slug: 'stix',
  bundleId: 'com.rileytestut.Delta',
  category: 'utilities',
  id: 'delta-1-7'
}

const metadataOf = async (page: string, params: object = {}, query: Query = {}): Promise<Metadata> => {
  const file = `../../${PAGES}${page === '' ? '' : `${page}/`}page.tsx`
  const answer = await (
    await modules[file]?.()
  )?.generateMetadata?.({
    params: Promise.resolve({ ...SUBJECT, ...(page.includes('games/[') ? { list: ['recent'] } : {}), ...params }),
    searchParams: Promise.resolve(query)
  })
  if (answer === undefined) {
    throw new Error(`${page} says nothing about itself`)
  }

  return answer
}

const titleOf = (metadata: Metadata): string =>
  typeof metadata.title === 'object' && metadata.title !== null && 'absolute' in metadata.title
    ? String(metadata.title.absolute)
    : String(metadata.title ?? '')

const found = pages.filter((page) => !SILENT.has(page) && !HIDDEN.includes(page))

/** Every page at once and before any test is timed: on a cold machine that alone is longer than a test may take. */
beforeAll(async () => {
  await Promise.all(Object.values(modules).map((load) => load()))
}, 120_000)

afterEach(() => {
  resetHub()
  resetCatalog()
})

describe('every page a search engine may find', () => {
  it('is among these', () => {
    expect(found.length).toBeGreaterThanOrEqual(18)
  })

  it.each(found)('/%s has a title, a description and one address', async (page) => {
    const metadata = await metadataOf(page)

    expect(titleOf(metadata)).not.toBe('')
    expect(metadata.description ?? '').not.toBe('')
    expect(metadata.description).not.toBe(titleOf(metadata))
    expect(metadata.alternates?.canonical).toMatch(/^\//)
    expect(metadata).not.toHaveProperty('robots')
  })

  it('has a title no other page has', async () => {
    const titles = await Promise.all(found.map(async (page) => titleOf(await metadataOf(page))))

    expect(titles.toSorted()).toEqual([...new Set(titles)].toSorted())
  })
})

describe('every page a search engine may not', () => {
  it.each(HIDDEN)('/%s says so, and has no address', async (page) => {
    const metadata = await metadataOf(page)

    expect(metadata.robots).toMatchObject({ index: false })
    expect(metadata.alternates?.canonical).toBeUndefined()
  })

  it.each(['apps', 'sources/[slug]/apps'])('/%s says so once it holds the results of a search', async (page) => {
    const metadata = await metadataOf(page, {}, { q: 'delta' })

    expect(metadata.robots).toMatchObject({ index: false })
    expect(metadata.alternates?.canonical).toBeUndefined()
    expect(await metadataOf(page, {}, { q: ' ' })).not.toHaveProperty('robots')
  })

  it.each(found.filter((page) => /\[(?:slug|bundleId|category)\]/.test(page)))(
    '/%s about nothing there is has neither a title nor an address',
    async (page) => {
      stubHub(EMPTY)
      stubCatalog(NOTHING)
      const metadata = await metadataOf(page, { slug: 'nobody', bundleId: 'com.example.nobody', category: 'nothing' })

      expect(metadata).toEqual({})
    }
  )
})

describe('the further pages of a list', () => {
  it.each([
    ['categories/[category]/[[...list]]', { list: ['recent'] }, {}, '/categories/utilities', 'Utilities'],
    [
      'categories/[category]/[[...list]]',
      { list: ['sources', '2'] },
      {},
      '/categories/utilities/sources/2',
      'Utilities, page 2'
    ],
    ['games/[...list]', { list: ['name'] }, {}, '/games/sources', 'All games'],
    ['games/[...list]', { list: ['sources', '3'] }, {}, '/games/sources/3', 'All games, page 3'],
    ['sources', {}, { page: '2' }, '/sources?page=2', 'Sources, page 2'],
    // The same sources again, in part.
    ['sources', {}, { page: '2', trust: 'official' }, '/sources', 'Sources']
  ] as const)('/%s, %o %o', async (page, params, query, canonical, title) => {
    const long = { listings: [], total: 500, nextOffset: null }
    stubHub({ search: () => Promise.resolve(long) })
    const metadata = await metadataOf(page, params, query)

    expect(metadata.alternates?.canonical).toBe(canonical)
    expect(titleOf(metadata)).toBe(title)
  })

  it.each([
    ['categories/[category]/[[...list]]', 'recent'],
    ['categories/[category]/[[...list]]', 'name'],
    ['catalogue/[[...list]]', 'recent'],
    ['games/[...list]', 'recent'],
    ['games/[...list]', 'name']
  ])(
    '/%s says that page 2 by %s is not for a search engine: it is the same apps in another order',
    async (page, order) => {
      const long = { listings: [], total: 500, nextOffset: null }
      stubHub({ search: () => Promise.resolve(long) })
      const metadata = await metadataOf(page, { list: [order, '2'] })

      expect(metadata.robots).toEqual({ index: false, follow: true })
      expect(metadata.alternates).toBeUndefined()
      expect(await metadataOf(page, { list: [order] })).not.toHaveProperty('robots')
    }
  )

  it('has no address for a page of the directory past its end', async () => {
    stubHub({ directory: () => Promise.resolve({ sources: [], total: 30 }) })

    expect((await metadataOf('sources', {}, { page: '99' })).alternates?.canonical).toBe('/sources')
  })

  it('has none for a page of a list past its end, which is not there', async () => {
    const long = { listings: [], total: 500, nextOffset: null }
    stubHub({ search: () => Promise.resolve(long) })

    expect(await metadataOf('games/[...list]', { list: ['recent', '99'] })).toEqual({})
    expect(await metadataOf('categories/[category]/[[...list]]', { list: ['recent', '99'] })).toEqual({})
  })
})

describe('a page about something for adults', () => {
  it('says so on the app’s page and its versions, and on a source’s and everything under it', async () => {
    const hubStub = await import('../helpers/hub.ts')
    const catalogStub = await import('../helpers/catalog.ts')
    const listing = { ...catalogStub.APP.listing, app: { ...catalogStub.APP.listing.app, sensitive: true } }
    stubHub({
      canonicalApp: () => Promise.resolve({ ...hubStub.CANONICAL, listing }),
      story: () => Promise.resolve(hubStub.storyFrom({ ...hubStub.NEWS[0]!, sensitive: true }))
    })
    stubCatalog({ source: () => Promise.resolve({ ...catalogStub.SOURCE, sensitive: true }) })

    for (const page of found.filter((name) => /\[(?:slug|bundleId)\]/.test(name))) {
      expect((await metadataOf(page)).other, page).toEqual({ rating: 'adult' })
    }
  })

  it('says nothing of the kind on any other', async () => {
    for (const page of found) {
      expect(await metadataOf(page), page).not.toHaveProperty('other')
    }
  })
})
