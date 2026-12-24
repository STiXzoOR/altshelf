import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import CategoryPage, { generateMetadata } from '@/app/[locale]/[store]/(hub)/categories/[category]/page'
import type { HubRepository, SearchQuery } from '@/data/hub-types'
import { resetHub, stubHub, UTILITIES_FRONT } from '../../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * The tests for the `(hub)/categories/[category]` tree (redesign §5): the category's name over the wash of one hero card,
 * and one list of everything in it, in the order the address says.
 */
vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const page = (category = 'utilities', store = 'all', search: Record<string, string> = {}) => ({
  params: Promise.resolve({ locale: 'en-GB', store, category }),
  searchParams: Promise.resolve(search)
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

    const sort = within(main.getByRole('group', { name: 'Sort' }))
    expect(
      sort.getAllByRole('button').map((option) => [option.textContent, option.getAttribute('aria-pressed')])
    ).toEqual([
      ['Most sources', 'true'],
      ['Recently updated', 'false'],
      ['A–Z', 'false']
    ])
    expect(within(main.getByRole('list', { name: 'Utilities' })).getAllByRole('listitem')).toHaveLength(1)
    expect(view.container.querySelectorAll('[data-slot="lockup-column"]')).toHaveLength(0)
  })

  it('has the most carried first, and `?sort=recent` and `?sort=name` reorder it', async () => {
    const asked = givenApps(3)
    for (const sort of [undefined, 'recent', 'name', 'nonsense']) {
      await CategoryPage(page('utilities', 'pal', sort === undefined ? {} : { sort }))
    }

    expect(asked).toEqual(
      ['sources', 'recent', 'name', 'sources'].map((sort) => ({
        q: '',
        category: 'utilities',
        store: 'pal',
        sort,
        offset: 0,
        limit: 48
      }))
    )
  })

  it('asks the server for the order a reader chooses, from the first page', async () => {
    const user = userEvent.setup()
    const written = vi.fn<(address: string, isShallow: boolean) => void>()
    givenApps(100)
    render(await CategoryPage(page('utilities', 'all', { page: '2' })), {
      searchParams: 'page=2',
      onUrlUpdate: (update) => written(update.queryString, update.options.shallow)
    })

    await user.click(screen.getByRole('button', { name: 'A–Z' }))

    expect(written).toHaveBeenCalledWith('?sort=name', false)
  })

  it('pages at 48, and keeps the order from one page to the next', async () => {
    const asked = givenApps(100)
    render(await CategoryPage(page('utilities', 'all', { sort: 'name', page: '2' })), {
      searchParams: 'sort=name&page=2'
    })
    const pages = within(screen.getByRole('navigation', { name: 'Pages' }))

    expect(asked[0]).toMatchObject({ sort: 'name', offset: 48, limit: 48 })
    expect(pages.getByText('Page 2 of 3')).toBeInTheDocument()
    expect(pages.getByRole('link', { name: 'Previous' })).toHaveAttribute('href', '/categories/utilities?sort=name')
    expect(pages.getByRole('link', { name: 'Next' })).toHaveAttribute('href', '/categories/utilities?sort=name&page=3')
  })

  it.each([
    ['999999999999999999999', 96],
    ['-4', 0],
    ['two', 0]
  ])('shows a page there is for `?page=%s`', async (wanted, offset) => {
    const asked = givenApps(100)
    await CategoryPage(page('utilities', 'all', { page: wanted }))

    expect(asked[0]?.offset).toBe(offset)
  })

  it('says how many there are', async () => {
    givenApps(100)
    render(await CategoryPage(page()))

    expect(screen.getByRole('status')).toHaveTextContent('100 apps')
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
    const german = { ...page(), params: Promise.resolve({ locale: 'de', store: 'pal', category: 'games' }) }

    await expect(CategoryPage(german)).rejects.toMatchObject({
      digest: expect.stringMatching(/^NEXT_REDIRECT;\w+;\/de\/games;308;$/)
    })
    await expect(CategoryPage(page('games'))).rejects.toMatchObject({
      digest: expect.stringContaining(';/games;308;')
    })
  })

  it('answers 404 for a category nothing is in', async () => {
    await expect(CategoryPage(page('lifestyle'))).rejects.toThrow()
  })

  it('describes itself for a link preview, by one address whatever the order', async () => {
    const metadata = await generateMetadata(page('utilities', 'all', { sort: 'name' }))

    expect(metadata.title).toBe('Utilities')
    expect(String(metadata.alternates?.canonical)).toMatch(/\/categories\/utilities$/)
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
    expect(screen.queryByRole('group', { name: 'Sort' })).toBeNull()
    expect(view.container.querySelector('[data-slot="editorial-card"]')).toBeNull()
  })
})
