import type { ReactElement } from 'react'
import { join } from 'node:path'
import { globSync } from 'tinyglobby'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { resetCatalog } from '../helpers/catalog.ts'
import { resetHub } from '../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../helpers/match-media.ts'
import { render } from '../helpers/render.tsx'

/**
 * What every page says of itself in schema.org's words, read from the page as it is drawn.
 */
vi.mock('@/data/hub', async () => ({ hub: (await import('../helpers/hub.ts')).currentHub }))
vi.mock('@/data/repository', async () => ({ repository: (await import('../helpers/catalog.ts')).currentRepository }))

const web = join(import.meta.dirname, '../..')
const PAGES = 'app/[locale]/[store]/(hub)/'
const SITE = 'https://altshelf.app'

/** Pages that answer with another's address, and pages nobody should find by searching. */
const LEFT_OUT = new Set(['submit', 'offline', 'share', '[...rest]'])

interface Thing {
  '@type': string
  [property: string]: unknown
}
interface Step {
  name: string
  item: string
}
interface PageProps {
  params: Promise<object>
  searchParams: Promise<object>
}

const modules = import.meta.glob<{ default: (props: PageProps) => Promise<ReactElement> }>('../../app/**/page.tsx')
// Not the crawlers' copies, which are these same pages: `crawled-pages.test.ts` holds each to its own.
const pages = globSync(['app/**/page.tsx', '!**/crawled/**'], { cwd: web })
  .map((file) => file.slice(PAGES.length).replace(/\/?page\.tsx$/, ''))
  .filter((page) => !LEFT_OUT.has(page))
  .toSorted()

const DELTA = 'com.rileytestut.Delta'

async function thingsOn(page: string, locale = 'en-GB'): Promise<Thing[]> {
  const file = `../../${PAGES}${page === '' ? '' : `${page}/`}page.tsx`
  const params = {
    locale,
    store: 'all',
    slug: 'stix',
    bundleId: DELTA,
    category: 'utilities',
    id: 'delta-1-7',
    ...(page.startsWith('games/[') ? { list: ['recent'] } : {})
  }
  const drawn = await (
    await modules[file]?.()
  )?.default({
    params: Promise.resolve(params),
    searchParams: Promise.resolve({})
  })
  const view = render(drawn ?? <p>nothing</p>)

  return [...view.container.querySelectorAll('script[type="application/ld+json"]')].flatMap((script) => {
    const data: { '@context': string; '@graph': Thing[] } = JSON.parse(script.textContent ?? '')
    expect(data['@context']).toBe('https://schema.org')

    return data['@graph']
  })
}

const typesOf = (things: readonly Thing[]): string[] => things.map((thing) => thing['@type']).toSorted()

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetHub()
  resetCatalog()
})

const LISTS = [
  'catalogue/[[...list]]',
  'apps',
  'categories/[category]/[[...list]]',
  'games',
  'games/[...list]',
  'games/emulators',
  'sources',
  'sources/[slug]',
  'sources/[slug]/apps'
]
const APPS = ['apps/[bundleId]', 'sources/[slug]/apps/[bundleId]']

const typesFor = (page: string): string[] => {
  if (page === '') {
    return ['Organization', 'WebSite']
  }
  return LISTS.includes(page)
    ? ['BreadcrumbList', 'CollectionPage']
    : APPS.includes(page)
      ? ['BreadcrumbList', 'SoftwareApplication']
      : ['BreadcrumbList']
}

describe('every page says what it is', () => {
  it('finds the pages it guards', () => {
    expect(pages).toEqual(expect.arrayContaining([...LISTS, ...APPS]))
  })

  it.each(pages)('/%s', async (page) => {
    const things = await thingsOn(page)

    expect(typesOf(things)).toEqual(typesFor(page))
    // AltShelf has no ratings, and a made-up one is the quickest way out of a search engine.
    expect(JSON.stringify(things)).not.toMatch(/"(?:aggregateRating|ratingValue|review)"/)
  })
})

describe('the way to a page', () => {
  it.each([
    ['apps/[bundleId]', ['/', '/games', `/apps/${DELTA}`]],
    ['apps/[bundleId]/versions', ['/', '/games', `/apps/${DELTA}`, `/apps/${DELTA}/versions`]],
    ['categories/[category]/[[...list]]', ['/', '/apps', '/categories/utilities']],
    ['games/emulators', ['/', '/games', '/games/emulators']],
    ['games/[...list]', ['/', '/games', '/games/sources']],
    ['catalogue/[[...list]]', ['/', '/catalogue']],
    ['news/[slug]/[id]', ['/', '/news', '/news/stix/delta-1-7']],
    ['sources/[slug]', ['/', '/sources', '/sources/stix']],
    ['sources/[slug]/news', ['/', '/sources', '/sources/stix', '/sources/stix/news']],
    [
      'sources/[slug]/apps/[bundleId]/versions',
      [
        '/',
        '/sources',
        '/sources/stix',
        '/sources/stix/apps',
        `/sources/stix/apps/${DELTA}`,
        `/sources/stix/apps/${DELTA}/versions`
      ]
    ],
    ['status', ['/', '/sources', '/status']],
    ['search', ['/', '/search']],
    ['guide', ['/', '/guide']]
  ])('/%s', async (page, trail) => {
    const crumbs = (await thingsOn(page)).find((thing) => thing['@type'] === 'BreadcrumbList')
    const steps = (crumbs?.['itemListElement'] ?? []) as Step[]

    expect(steps.map((step) => step.item)).toEqual(trail.map((path) => (path === '/' ? SITE : `${SITE}${path}`)))
    expect(steps.every((step) => step.name !== '')).toBe(true)
  })
})

describe('in another language', () => {
  const addressesIn = async (page: string): Promise<string[]> =>
    [...JSON.stringify(await thingsOn(page, 'el')).matchAll(/"(?:url|item)":"([^"]+)"/g)].map((match) => match[1] ?? '')

  it('a page of the site’s own words, and each on the way to it, has the address of that language', async () => {
    const addresses = await addressesIn('categories/[category]/[[...list]]')

    expect(addresses).toEqual(
      expect.arrayContaining([`${SITE}/el/categories/utilities`, `${SITE}/el`, `${SITE}/el/apps`])
    )
    // The apps on it are their publishers', and have one address.
    expect(addresses.filter((address) => /\/apps\/./.test(address)).every((address) => !address.includes('/el/'))).toBe(
      true
    )
  })

  it('an app has the English one', async () => {
    expect(await addressesIn('apps/[bundleId]')).toEqual(
      expect.arrayContaining([`${SITE}/apps/${DELTA}`, `${SITE}/el/games`])
    )
  })
})
