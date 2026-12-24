import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { CLIP, DELTA } from '@altshelf/constants/test-support/catalog'
import CategoryPage, { generateMetadata } from '@/app/[locale]/[store]/(hub)/categories/[category]/page'
import type { HubRepository } from '@/data/hub-types'
import { resetHub, stubHub, UTILITIES_FRONT } from '../../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * The tests for the `(hub)/categories/[category]` tree: `apps.apple.com`'s grouping page (§20.8), read from its DOM
 * on 2026-09-06 — the category's name as the title, the hero carousel under the ambient background, the lockup
 * shelves with a way to all of each, the chart cards at the foot.
 */
vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const page = (category = 'utilities', store = 'all') => ({
  params: Promise.resolve({ locale: 'en-GB', store, category }),
  searchParams: Promise.resolve({})
})

beforeEach(() => {
  stubMatchMediaAtWidth(1440)
})

afterEach(() => {
  resetHub()
})

describe('/categories/[category]', () => {
  it("is the App Store's grouping page: the category's name as the title, its featured apps as the hero carousel under the ambient background", async () => {
    const view = render(await CategoryPage(page()))

    expect(screen.getByRole('heading', { level: 1, name: 'Utilities' })).toBeInTheDocument()
    const featured = within(screen.getByRole('region', { name: 'Featured' }))
    expect(featured.getByRole('link', { name: /Delta/ })).toHaveAttribute(
      'href',
      `/apps/${encodeURIComponent(DELTA.app.bundleId)}`
    )
    expect(view.container.querySelector('[data-slot="editorial-card"]')).not.toBeNull()
    expect(view.container.querySelector('[data-slot="ambient"]')).not.toBeNull()
  })

  it('shelves what is new, what the most sources carry, and the sources carrying most of it, each with a way to all of it', async () => {
    render(await CategoryPage(page()))

    const recent = within(screen.getByRole('region', { name: 'New and updated' }))
    expect(recent.getByRole('link', { name: /Clip/ })).toBeInTheDocument()
    expect(recent.getByRole('link', { name: /See all/ })).toHaveAttribute(
      'href',
      '/apps?category=utilities&sort=recent'
    )

    const popular = within(screen.getByRole('region', { name: 'Carried by the most sources' }))
    expect(popular.getAllByRole('link', { name: /Clip|Delta/ })).toHaveLength(2)
    expect(popular.getByRole('link', { name: /See all/ })).toHaveAttribute('href', '/apps?category=utilities')

    const sources = within(screen.getByRole('region', { name: 'Top sources' }))
    expect(sources.getByRole('link', { name: /STiX Apps/ })).toHaveAttribute('href', '/sources/stix')
    expect(sources.getByRole('link', { name: /See all/ })).toHaveAttribute('href', '/sources')
    expect(sources.getByText('1')).toBeInTheDocument()
  })

  it('sets its title on the page above the card, at every width', async () => {
    const view = render(await CategoryPage(page()))
    const title = view.container.querySelector('[data-slot="category-title"]')

    // The card keeps the gutter on a phone, so nothing is left for a title to lie over.
    expect(title).not.toHaveClass('absolute')
    expect(title?.querySelector('h1')).toHaveClass('text-large-title')
    expect(title?.querySelector('h1')).not.toHaveClass('text-white/92')
  })

  it('shows no hero at all when nothing in the category has a screenshot', async () => {
    stubHub({ categoryFront: () => Promise.resolve({ ...UTILITIES_FRONT, featured: [] }) })
    const view = render(await CategoryPage(page()))

    expect(screen.queryByRole('region', { name: 'Featured' })).not.toBeInTheDocument()
    expect(view.container.querySelector('[data-slot="ambient"]')).toBeNull()
    expect(screen.getByRole('heading', { level: 1, name: 'Utilities' })).toBeInTheDocument()
  })

  it('sends `/categories/games` to `/games` for good, in the reader’s language and with no store in the address', async () => {
    const refused = CategoryPage({
      ...page('games', 'pal'),
      params: Promise.resolve({ locale: 'de', store: 'pal', category: 'games' })
    })

    await expect(refused).rejects.toMatchObject({
      digest: expect.stringMatching(/^NEXT_REDIRECT;\w+;\/de\/games;308;$/)
    })
    await expect(CategoryPage(page('games'))).rejects.toMatchObject({ digest: expect.stringContaining(';/games;308;') })
  })

  it('answers 404 for a category nothing is in', async () => {
    await expect(CategoryPage(page('lifestyle'))).rejects.toThrow()
  })

  it('describes itself for a link preview', async () => {
    const metadata = await generateMetadata(page())

    expect(metadata.title).toBe('Utilities')
    expect(metadata.alternates?.canonical).toContain('/categories/utilities')
  })

  it('has no axe violations', async () => {
    stubHub({ categoryFront: () => Promise.resolve({ ...UTILITIES_FRONT, recent: [CLIP] }) })
    const view = render(await CategoryPage(page()))
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('the category page’s wash (2026-09-07)', () => {
  it('positions nothing around its wash, which measures against the chrome', async () => {
    const view = render(await CategoryPage(page()))

    // The Apps page's wash is 2088 × 1080 at 2000 wide, apps.apple.com's to the pixel; the category page's was
    // clipped to the centred column with hard edges because its body was positioned.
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
      categoryFront: () =>
        Promise.resolve({ category: 'utilities', featured: [], recent: [], popular: [], sources: [] })
    })

    const view = render(await CategoryPage(page('utilities', 'pal')))

    expect(screen.getByRole('heading', { level: 1, name: 'Utilities' })).toBeInTheDocument()
    expect(view.container.querySelector('[data-slot="empty-state"]')).not.toBeNull()
    expect(screen.queryByRole('region', { name: 'New and updated' })).toBeNull()
    expect(view.container.querySelector('[data-slot="editorial-card"]')).toBeNull()
  })
})
