import { type RenderResult, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { CLIP, DELTA, DOLPHIN } from '@altshelf/constants/test-support/catalog'
import SourcePage, { generateMetadata } from '@/app/[locale]/(hub)/sources/[slug]/page'
import { BUNDLE_ID, expectNotFound, NOTHING, resetCatalog, SLUG, SOURCE, stubCatalog } from '../../helpers/catalog'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * The tests for the `(hub)/sources/[slug]` tree.
 *
 * They live under `__tests__/app/sources/` rather than mirroring the route-group path: `(hub)` and `[slug]` are
 * both glob syntax, and a directory named for them is a directory the test runner may or may not find depending on
 * which matcher it happens to use.
 */
vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog')
  return { repository: helpers.currentRepository }
})

const LOCALE = 'en-GB'

const params = (slug = SLUG) => ({
  params: Promise.resolve({ locale: LOCALE, slug }),
  searchParams: Promise.resolve({})
})

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetCatalog()
})

describe('the source storefront', () => {
  it('names the source as the page heading', async () => {
    render(await SourcePage(params()))
    expect(screen.getByRole('heading', { level: 1, name: SOURCE.name })).toBeInTheDocument()
  })

  it('shows what a reviewer decided about the publisher', async () => {
    render(await SourcePage(params()))

    // Trust and health are the two things a visitor cannot learn from the feed itself, so they lead.
    expect(screen.getByText('Developer')).toBeInTheDocument()
    expect(screen.getByText('Online')).toBeInTheDocument()
  })

  it('offers the feed address for a client that wants it typed in', async () => {
    render(await SourcePage(params()))
    expect(screen.getByText(SOURCE.feedUrl)).toBeInTheDocument()
  })

  it("spaces its sections by the App Store's 30px from sm, and 48 after the hero", async () => {
    const view = render(await SourcePage(params()))

    const stack = view.container.querySelector('[data-slot="source-stack"]')
    expect(stack).toHaveClass('gap-8', 'sm:gap-7.5', 'px-6.25', 'lg:px-10')
    expect(stack).not.toHaveClass('lg:gap-10', 'px-4')
    expect(view.container.querySelector('[data-slot="hero-carousel"]')).toHaveClass('sm:pb-4.5')
  })

  it('shows the apps the source carries', async () => {
    render(await SourcePage(params()))
    expect(screen.getAllByRole('link', { name: /Delta/ }).length).toBeGreaterThan(0)
  })

  it('answers 404 for a slug nobody has', async () => {
    stubCatalog(NOTHING)
    await expectNotFound(() => SourcePage(params('nobody')))
  })

  it('describes itself for a link preview', async () => {
    const metadata = await generateMetadata(params())

    expect(metadata.title).toBe(SOURCE.name)
    expect(metadata.description).toBeTruthy()
    expect(metadata.alternates?.canonical).toBe(`/sources/${SLUG}`)
    expect(metadata.openGraph?.title).toBe(SOURCE.name)
  })

  it('says nothing about a source it cannot find rather than inventing a title', async () => {
    stubCatalog(NOTHING)
    const metadata = await generateMetadata(params('nobody'))

    expect(metadata.title).toBeUndefined()
  })
})

/** Milestone 4b (§19.6): the storefront's sidebar searches that source's apps. */
describe('the source page’s sidebar', () => {
  it('searches this source’s apps from the sidebar', async () => {
    render(await SourcePage(params()))

    expect(screen.getByRole('search', { name: 'Search apps' })).toHaveAttribute('action', `/sources/${SLUG}/apps`)
  })
})

/** Milestone 4b (§19.7): the source page is a storefront front, from the hero down. */
describe('the source page as a storefront front', () => {
  const ribbonOf = (view: RenderResult) => {
    const ribbon = view.container.querySelector<HTMLElement>('[data-slot="ribbon"]')
    if (ribbon === null) {
      throw new Error('no ribbon')
    }
    return ribbon
  }

  const titleOf = (view: RenderResult) => {
    const title = view.container.querySelector<HTMLElement>('[data-slot="source-title"]')
    if (title === null) {
      throw new Error('no source title')
    }
    return within(title)
  }

  it("opens as the App Store's developer page: the round mark before the name as the title, the subtitle as the lede, trust and health, Add and Share", async () => {
    const view = render(await SourcePage(params()))
    const title = titleOf(view)

    expect(title.getByRole('heading', { level: 1, name: SOURCE.name })).toBeInTheDocument()
    expect(title.getByText('Apps by STiX')).toBeInTheDocument()
    expect(title.getByText('Developer')).toBeInTheDocument()
    expect(title.getByText('Online')).toBeInTheDocument()
    expect(view.container.querySelector('[data-slot="source-title"] [data-slot="source-icon"]')).not.toBeNull()
    expect(title.getByRole('button', { name: 'Add this source' })).toHaveAttribute('aria-haspopup', 'dialog')
    expect(title.getByRole('button', { name: 'Share' })).toBeInTheDocument()
    expect(view.container.querySelector('[data-slot="hero"]')).toBeNull()
  })

  it("leads with a category page's hero: the featured apps as the carousel under the ambient glow", async () => {
    const view = render(await SourcePage(params()))
    const featured = screen.getByRole('region', { name: 'Featured' })

    expect(featured.querySelector('[data-slot="hero-card-ground"]')).toHaveClass('lg:aspect-[1100/540]')
    // One featured app here, so no dots: the shelf draws them for more than one card.
    expect(view.container.querySelector('[data-slot="ambient"]')).not.toBeNull()
    expect(view.container.querySelector('[data-slot="ambient-glow"]')).toBeNull()
  })

  it('counts what the source carries in the ribbon, leaving out anything at zero', async () => {
    const view = render(await SourcePage(params()))
    const ribbon = ribbonOf(view)
    const labels = within(ribbon)
      .getAllByRole('term')
      .map((term) => term.textContent)

    expect(labels).toEqual(['Apps', 'PAL', 'Sideload', 'News', 'Updated'])
    const facts = [...ribbon.querySelectorAll('[data-slot="ribbon-item"]')].map(
      (item) => `${item.querySelector('dt')?.textContent} ${item.querySelector('dd')?.textContent}`
    )
    expect(facts).toContain('Apps 42')
    expect(facts).toContain('News 2')
    expect(facts).toContain('Updated 3 Sept')
  })

  it('drops the news and the update from the ribbon when there are none', async () => {
    stubCatalog({
      source: () => {
        const { lastIndexedAt: _unreached, ...never } = SOURCE
        return Promise.resolve(never)
      },
      news: () => Promise.resolve([])
    })
    const view = render(await SourcePage(params()))
    const labels = within(ribbonOf(view))
      .getAllByRole('term')
      .map((term) => term.textContent)

    expect(labels).toEqual(['Apps', 'PAL', 'Sideload'])
  })

  it('puts the store switch under the title for a phone', async () => {
    const view = render(await SourcePage(params()))
    const under = view.container.querySelector('[data-slot="source-store-switch"]')

    expect(under).toHaveClass('sm:hidden')
    expect(within(under as HTMLElement).getByRole('group', { name: 'Store' })).toBeInTheDocument()
  })

  it('features what the publisher chose, in their order', async () => {
    render(await SourcePage(params()))
    const featured = within(screen.getByRole('region', { name: 'Featured' }))

    expect(featured.getByRole('link', { name: /Delta/ })).toHaveAttribute(
      'href',
      `/sources/${SLUG}/apps/${encodeURIComponent(BUNDLE_ID)}`
    )
    expect(featured.queryByRole('link', { name: /Clip/ })).not.toBeInTheDocument()
  })

  it('features the apps with screenshots when the publisher chose none', async () => {
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, featuredApps: [] }) })
    render(await SourcePage(params()))
    const featured = within(screen.getByRole('region', { name: 'Featured' }))

    expect(featured.getByRole('link', { name: /Delta/ })).toBeInTheDocument()
    expect(featured.queryByRole('link', { name: /Clip/ })).not.toBeInTheDocument()
  })

  it('features nothing when nothing has artwork', async () => {
    stubCatalog({
      source: () => Promise.resolve({ ...SOURCE, featuredApps: [] }),
      listings: () => Promise.resolve([CLIP, DOLPHIN])
    })
    render(await SourcePage(params()))

    expect(screen.queryByRole('region', { name: 'Featured' })).not.toBeInTheDocument()
  })

  it('shelves the news when the source has any', async () => {
    render(await SourcePage(params()))
    const news = within(screen.getByRole('region', { name: 'News' }))

    expect(news.getByText('Delta 1.7 brings Nintendo DS support')).toBeInTheDocument()
    expect(news.getByRole('link', { name: /See all/ })).toHaveAttribute('href', `/sources/${SLUG}/news`)
  })

  it('shelves no news when there is none', async () => {
    stubCatalog({ news: () => Promise.resolve([]) })
    render(await SourcePage(params()))

    expect(screen.queryByRole('region', { name: 'News' })).not.toBeInTheDocument()
  })

  it('lists the first twelve apps as lockups, with the way to all of them', async () => {
    const many = Array.from({ length: 15 }, (_, index) => ({
      ...DELTA,
      app: { ...DELTA.app, bundleId: `com.example.app${index}`, name: `App ${index}` }
    }))
    stubCatalog({ listings: () => Promise.resolve(many) })
    render(await SourcePage(params()))
    const apps = within(screen.getByRole('region', { name: 'Apps' }))

    expect(apps.getAllByRole('link', { name: /^App \d+/ })).toHaveLength(12)
    expect(apps.getByRole('link', { name: /See all/ })).toHaveAttribute('href', `/sources/${SLUG}/apps`)
  })

  it('says who the publisher is, and where, under About', async () => {
    render(await SourcePage(params()))
    const about = within(screen.getByRole('region', { name: 'About' }))

    expect(about.getByText(/A small source of emulators/)).toBeInTheDocument()
    expect(about.getByRole('link', { name: /Website/ })).toHaveAttribute('href', SOURCE.website)
  })

  it('ends with the report link', async () => {
    render(await SourcePage(params()))

    expect(screen.getByRole('link', { name: 'Report this source' })).toHaveAttribute(
      'href',
      expect.stringContaining('issues')
    )
  })

  it('shows the title and one empty state for a source with nothing in it', async () => {
    stubCatalog({ listings: () => Promise.resolve([]), news: () => Promise.resolve([]) })
    const view = render(await SourcePage(params()))

    expect(titleOf(view).getByRole('heading', { level: 1, name: SOURCE.name })).toBeInTheDocument()
    expect(screen.getByText('No apps yet')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add this source anyway' })).toHaveAttribute('aria-haspopup', 'dialog')
    expect(screen.queryByRole('region', { name: 'Apps' })).not.toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = render(await SourcePage(params()))
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
