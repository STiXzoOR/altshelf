import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import CategoryPage, { generateMetadata } from '@/app/[locale]/[store]/(hub)/categories/[category]/[[...list]]/page'
import type { HubRepository, SearchQuery } from '@/data/hub-types'
import { resetHub, stubHub, UTILITIES_FRONT } from '../../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * The tests for the `(hub)/categories/[category]` tree (redesign §5): the category's name over the wash of one hero card,
 * and one list of everything in it, in the order the path says.
 */
vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const page = (category = 'utilities', store = 'all', list?: string[], locale = 'en-GB') => ({
  params: Promise.resolve({ locale, store, category, ...(list === undefined ? {} : { list }) }),
  searchParams: Promise.resolve({})
})

/** Records what the page asks the catalogue for, and answers with a category of `total` apps. */
const givenApps = (total: number): SearchQuery[] => {
  const asked: SearchQuery[] = []
  stubHub({
    categoryFront: () => Promise.resolve({ ...UTILITIES_FRONT, total }),
    search: (query) => {
      asked.push(query)
      return Promise.resolve({ listings: [DELTA], total, nextOffset: null })
    }
  })
  return asked
}

beforeEach(() => {
  stubMatchMediaAtWidth(1440)
})

afterEach(() => {
  resetHub()
})

describe('/categories/[category]', () => {
  it('is the wash, the large title with a back button, one hero card, a sort and one list', async () => {
    const view = render(await CategoryPage(page()), { device: 'phone' })
    const main = within(screen.getByRole('main'))

    expect(main.getByRole('heading', { level: 1, name: 'Utilities' })).toHaveClass('text-large-title')
    expect(main.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/apps')
    expect(view.container.querySelector('[data-slot="ambient"]')).not.toBeNull()
    // The first featured app, and not a strip of them.
    const cards = view.container.querySelectorAll('[data-slot="editorial-card"]')
    expect(cards).toHaveLength(1)
    expect(cards[0]?.querySelector('a')).toHaveAttribute('href', '/apps/com.rileytestut.Delta')

    const sort = within(main.getByRole('navigation', { name: 'Sort' }))
    expect(sort.getAllByRole('link').map((option) => [option.textContent, option.getAttribute('href')])).toEqual([
      ['Most sources', '/categories/utilities'],
      ['Recently updated', '/categories/utilities/recent'],
      ['A–Z', '/categories/utilities/name']
    ])
    expect(sort.getByRole('link', { name: 'Most sources' })).toHaveAttribute('aria-current', 'page')
    expect(within(main.getByRole('list', { name: 'Utilities' })).getAllByRole('listitem')).toHaveLength(1)
    expect(view.container.querySelectorAll('[data-slot="lockup-column"]')).toHaveLength(0)
  })

  it('has the most carried first, and the path says any other order', async () => {
    const asked = givenApps(3)
    for (const list of [undefined, ['recent'], ['name']]) {
      await CategoryPage(page('utilities', 'pal', list))
    }

    expect(asked).toEqual(
      ['sources', 'recent', 'name'].map((sort) => ({
        q: '',
        category: 'utilities',
        store: 'pal',
        sort,
        offset: 0,
        limit: 48
      }))
    )
  })

  it('pages at 48, and keeps the order from one page to the next', async () => {
    const asked = givenApps(100)
    render(await CategoryPage(page('utilities', 'all', ['name', '2'])))
    const pages = within(screen.getByRole('navigation', { name: 'Pages' }))

    expect(asked[0]).toMatchObject({ sort: 'name', offset: 48, limit: 48 })
    expect(pages.getByText('Page 2 of 3')).toBeInTheDocument()
    expect(pages.getByRole('link', { name: 'Previous' })).toHaveAttribute('href', '/categories/utilities/name')
    expect(pages.getByRole('link', { name: 'Next' })).toHaveAttribute('href', '/categories/utilities/name/3')
    // Another order starts at its first page.
    expect(screen.getByRole('link', { name: 'Recently updated' })).toHaveAttribute(
      'href',
      '/categories/utilities/recent'
    )
  })

  it.each([
    [['sources'], '/categories/utilities'],
    [['sources', '1'], '/categories/utilities'],
    [['recent', '1'], '/categories/utilities/recent']
  ])('sends what is spelled out in %j to its one address, for good', async (list, address) => {
    await expect(CategoryPage(page('utilities', 'all', list))).rejects.toMatchObject({
      digest: expect.stringContaining(`;${address};308;`)
    })
    await expect(CategoryPage(page('utilities', 'all', list, 'de'))).rejects.toMatchObject({
      digest: expect.stringContaining(`;/de${address};308;`)
    })
  })

  it('answers 404 for an order it does not have, and reads nothing for it', async () => {
    const asked = givenApps(100)

    await expect(CategoryPage(page('utilities', 'all', ['nonsense']))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
    expect(asked).toEqual([])
  })

  it('answers 404 past the end', async () => {
    stubHub({
      categoryFront: () => Promise.resolve({ ...UTILITIES_FRONT, total: 100 }),
      search: () => Promise.resolve({ listings: [], total: 100, nextOffset: null })
    })

    await expect(CategoryPage(page('utilities', 'all', ['recent', '4']))).rejects.toThrow(
      'NEXT_HTTP_ERROR_FALLBACK;404'
    )
  })

  it('shows the last page where only the reader’s store has fewer, because a preference is no wrong address', async () => {
    stubHub({
      categoryFront: () => Promise.resolve({ ...UTILITIES_FRONT, total: 60 }),
      search: (query) => {
        const total = query.store === undefined ? 200 : 60
        const listings = (query.offset ?? 0) < total ? [DELTA] : []
        return Promise.resolve({ listings, total, nextOffset: null })
      }
    })
    render(await CategoryPage(page('utilities', 'pal', ['recent', '4'])))

    expect(screen.getByText('Page 2 of 2')).toBeInTheDocument()
    expect(screen.getAllByRole('list', { name: 'Utilities' })).toHaveLength(1)
  })

  it('says how many there are', async () => {
    givenApps(100)
    render(await CategoryPage(page()))

    // The chrome's offline banner is a status too, and is empty while there is a network.
    expect(screen.getAllByRole('status').map((status) => status.textContent)).toEqual(['', '100 apps'])
  })

  it('has the sources that carry the most of it, under “Sources with Utilities”', async () => {
    render(await CategoryPage(page()))
    const sources = within(screen.getByRole('region', { name: 'Sources with Utilities' }))

    expect(sources.getByRole('link', { name: /STiX Apps/ })).toHaveAttribute('href', '/sources/stix')
  })

  it('shows no hero at all when nothing in the category has a screenshot', async () => {
    stubHub({ categoryFront: () => Promise.resolve({ ...UTILITIES_FRONT, featured: [] }) })
    const view = render(await CategoryPage(page()))

    expect(screen.queryByRole('region', { name: 'Featured' })).not.toBeInTheDocument()
    expect(view.container.querySelector('[data-slot="ambient"]')).toBeNull()
    expect(screen.getByRole('list', { name: 'Utilities' })).toBeInTheDocument()
  })

  it('sends `/categories/games` to `/games` for good, in the reader’s language and with no store in the address', async () => {
    await expect(CategoryPage(page('games', 'pal', undefined, 'de'))).rejects.toMatchObject({
      digest: expect.stringMatching(/^NEXT_REDIRECT;\w+;\/de\/games;308;$/)
    })
    await expect(CategoryPage(page('games'))).rejects.toMatchObject({
      digest: expect.stringContaining(';/games;308;')
    })
    // An order of it is the list's, which Games has too.
    await expect(CategoryPage(page('games', 'all', ['recent']))).rejects.toMatchObject({
      digest: expect.stringContaining(';/games/recent;308;')
    })
  })

  it('answers 404 for a category nothing is in', async () => {
    await expect(CategoryPage(page('lifestyle'))).rejects.toThrow()
  })

  it('describes itself for a link preview, by one address whatever the order, and by its own from page 2', async () => {
    givenApps(100)
    const plain = await generateMetadata(page('utilities', 'all', ['name']))
    const second = await generateMetadata(page('utilities', 'all', ['sources', '2']))

    expect(plain.title).toBe('Utilities')
    expect(plain.alternates?.canonical).toBe('/categories/utilities')
    expect(second.title).toBe('Utilities, page 2')
    expect(second.alternates?.canonical).toBe('/categories/utilities/sources/2')
    // Every page of a list is shared with the list's one picture.
    expect(second.openGraph?.images).toMatchObject([{ url: '/categories/utilities/opengraph-image' }])
    expect(await generateMetadata(page('utilities', 'all', ['nonsense']))).toEqual({})
  })

  it('has no axe violations', async () => {
    givenApps(100)
    const view = render(await CategoryPage(page()))
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })

  it('positions nothing around its wash, which measures against the chrome', async () => {
    const view = render(await CategoryPage(page()))

    expect(view.container.querySelector('[data-slot="category-body"]')).not.toHaveClass('relative')
  })
})

describe('/categories/[category] under a reader’s store (ADR 0043)', () => {
  it('asks for the category under the path’s store', async () => {
    const categoryFront = vi.fn<HubRepository['categoryFront']>(() => Promise.resolve(UTILITIES_FRONT))
    stubHub({ categoryFront })

    render(await CategoryPage(page('utilities', 'classic')))

    expect(categoryFront).toHaveBeenCalledWith('utilities', 'classic')
  })

  it('shows the title and one empty state when the store has nothing in the category, rather than a 404', async () => {
    stubHub({
      categoryFront: () => Promise.resolve({ category: 'utilities', total: 0, featured: [], popular: [], sources: [] })
    })

    const view = render(await CategoryPage(page('utilities', 'pal')))

    expect(screen.getByRole('heading', { level: 1, name: 'Utilities' })).toBeInTheDocument()
    expect(view.container.querySelector('[data-slot="empty-state"]')).not.toBeNull()
    expect(screen.queryByRole('navigation', { name: 'Sort' })).toBeNull()
    expect(view.container.querySelector('[data-slot="editorial-card"]')).toBeNull()
  })
})
