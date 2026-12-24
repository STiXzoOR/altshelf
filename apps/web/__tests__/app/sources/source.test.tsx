import { type RenderResult, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { CLIP, DELTA, DOLPHIN } from '@altshelf/constants/test-support/catalog'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import SourcePage, { generateMetadata } from '@/app/[locale]/[store]/(hub)/sources/[slug]/page'
import type { CatalogRepository } from '@/data/repository'
import { BUNDLE_ID, expectNotFound, NOTHING, resetCatalog, SLUG, SOURCE, stubCatalog } from '../../helpers/catalog'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'
import { chooseStore, linksOf } from '../../helpers/store'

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

vi.mock('@/lib/open-link', () => ({ openLink: vi.fn<(href: string) => void>() }))

const LOCALE = 'en-GB'

const TRUST_WORDS = { official: 'Official', developer: 'Developer', community: 'Community', unverified: 'Unverified' }

const params = (slug = SLUG, store = 'all') => ({
  params: Promise.resolve({ locale: LOCALE, store, slug }),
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

    // Trust and health are the two things a visitor cannot learn from the feed itself, so they lead: in the hero's
    // meta line, and again under Information.
    expect(screen.getAllByText('Developer').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Online').length).toBeGreaterThan(0)
  })

  it('offers the feed address for a client that wants it typed in', async () => {
    render(await SourcePage(params()))
    expect(screen.getByText(SOURCE.feedUrl)).toBeInTheDocument()
  })

  it("spaces its sections by the App Store's 30px from sm, and 48 after the hero", async () => {
    const view = render(await SourcePage(params()))

    const stack = view.container.querySelector('[data-slot="source-detail"]')
    expect(stack).toHaveClass('gap-8', 'sm:gap-7.5', 'px-(--gutter)')
    expect(stack).not.toHaveClass('lg:gap-10', 'px-4')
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

/** Milestone 4c, Task 36 (§20.9): the source page is the product page, from the hero down to the last pixel. */
describe('the source page as the product page', () => {
  const ribbonOf = (view: RenderResult) => {
    const ribbon = view.container.querySelector<HTMLElement>('[data-slot="ribbon"]')
    if (ribbon === null) {
      throw new Error('no ribbon')
    }
    return ribbon
  }

  const heroOf = (view: RenderResult) => {
    const hero = view.container.querySelector<HTMLElement>('[data-slot="hero"]')
    if (hero === null) {
      throw new Error('no hero')
    }
    return within(hero)
  }

  it("opens as the App Store's product page: the tinted hero with its icon at hero size, the name at the header role, the subtitle, the meta line, Add and the link to copy on the tint", async () => {
    const view = render(await SourcePage(params()), { device: 'phone' })
    const hero = heroOf(view)

    expect(view.container.querySelector('[data-slot="hero"]')).toHaveAttribute('data-variant', 'source')
    expect(hero.getByRole('heading', { level: 1, name: SOURCE.name })).toHaveClass('text-header')
    expect(hero.getByText('Apps by STiX')).toHaveClass('text-body')
    // "Developer · Online · 42 apps", as the product page's "Free · AltStore PAL · Carried by 3 sources".
    expect(view.container.querySelector('[data-slot="hero-meta"]')).toHaveTextContent('Developer · Online · 42 apps')
    expect(
      view.container.querySelector('[data-slot="hero"] [data-slot="source-icon"][data-size="hero"]')
    ).not.toBeNull()
    expect(hero.getByRole('button', { name: 'Add STiX Apps' })).toHaveAttribute('aria-haspopup', 'dialog')
    expect(hero.getByRole('button', { name: 'Copy link' })).toBeInTheDocument()
    expect(view.container.querySelector('[data-slot="source-title"]')).toBeNull()
    // The way back is the directory, and the bar a phone gets once the header has gone offers the same Add.
    expect(hero.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/sources')
    const bar = within(view.container.querySelector('[data-slot="product-bar"]') as HTMLElement)
    expect(bar.getByText(SOURCE.name)).toBeInTheDocument()
    expect(bar.getByRole('button', { name: 'Add STiX Apps' })).toBeInTheDocument()
    // The publisher's colour reaches the chrome, so the phone's bar is tinted with it as an app's is.
    const chrome = view.container.querySelector('[data-slot="storefront-chrome"]') as HTMLElement
    expect(chrome.style.getPropertyValue('--tint')).not.toBe('')
  })

  it("stacks its body at the product page's rhythm: the ribbon 13 under the hero and outside it, the featured strip 13 under the ribbon, 30 between sections", async () => {
    const view = render(await SourcePage(params()))
    const stack = view.container.querySelector('[data-slot="source-detail"]')

    expect(stack).toHaveClass('gap-8', 'sm:gap-7.5', 'px-(--gutter)', 'pt-3', 'pb-6', 'lg:pb-8')
    expect(view.container.querySelector('[data-slot="hero"] [data-slot="ribbon"]')).toBeNull()
    // The ribbon and the line under it share the box, so the strip keeps its 16 whether the line shows or not.
    expect(ribbonOf(view).parentElement).toHaveClass('pt-3.75', 'pb-4', 'gap-4')
    expect(screen.getByRole('region', { name: 'Featured' })).toHaveClass('sm:-mt-4.25')
    // The product page's order: the strip, the description, what is new, the rest, Information, the report link.
    // A featured card's name is a heading at the sections' level, as News and Apps are.
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'Classic games, one app',
      'News',
      'Apps',
      'Information'
    ])
  })

  it("shows the publisher's featured apps as Today cards where the product page's screenshots sit, and no carousel", async () => {
    const view = render(await SourcePage(params()))
    const featured = screen.getByRole('region', { name: 'Featured' })

    expect(featured.querySelectorAll('[data-slot="editorial-card"]')).toHaveLength(1)
    expect(view.container.querySelector('[data-slot="hero-carousel"]')).toBeNull()
    expect(view.container.querySelector('[data-slot="ambient"]')).toBeNull()
  })

  it('counts what the source carries in the ribbon, leaving out anything at zero', async () => {
    const view = render(await SourcePage(params()))
    const ribbon = ribbonOf(view)
    const labels = within(ribbon)
      .getAllByRole('term')
      .map((term) => term.textContent)

    // Trust leads, as age does on the product page (spec §9, 2026-09-07); Content only when a reviewer flagged it.
    expect(labels).toEqual(['Trust', 'Apps', 'PAL', 'Sideload', 'News', 'Updated'])
    const facts = [...ribbon.querySelectorAll('[data-slot="ribbon-item"]')].map(
      (item) => `${item.querySelector('dt')?.textContent} ${item.querySelector('dd')?.textContent}`
    )
    expect(facts).toContain(`Trust ${TRUST_WORDS[SOURCE.trust]}`)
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

    expect(labels).toEqual(['Trust', 'Apps', 'PAL', 'Sideload'])
  })

  it('paints nothing from the icon of a source that calls itself nsfw, though no reviewer has flagged it', async () => {
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, flags: [], sensitive: true }) })
    const view = render(await SourcePage(params()))

    expect(view.container.querySelector('[data-slot="hero"]')).not.toBeNull()
    expect(view.container.querySelector('[data-slot="hero-art"]')).toBeNull()
  })

  it("shows what a reviewer flagged as Content in the ribbon, the words joined by ·, at the product page's badge geometry", async () => {
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, trust: 'unverified', flags: ['nsfw', 'tweaked'] }) })
    const view = render(await SourcePage(params()))
    const ribbon = ribbonOf(view)
    const facts = [...ribbon.querySelectorAll('[data-slot="ribbon-item"]')].map(
      (item) => `${item.querySelector('dt')?.textContent} ${item.querySelector('dd')?.textContent}`
    )

    expect(facts.slice(0, 2)).toEqual(['Trust Unverified', 'Content Sensitive · Tweaked'])
  })

  it('explains the trust and the labels in one line under the ribbon, dismissed with Got it (2026-09-07)', async () => {
    localStorage.clear()
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, trust: 'unverified', flags: ['nsfw', 'tweaked'] }) })
    const view = render(await SourcePage(params()))

    const line = await screen.findByText(
      'Nobody has reviewed who publishes this source, and a reviewer labelled it Sensitive and Tweaked.'
    )
    const gate = line.closest('[data-slot="notice-gate"]') as HTMLElement
    expect(view.container.querySelectorAll('[data-slot="notice-gate"]')).toHaveLength(1)
    expect(ribbonOf(view).compareDocumentPosition(gate) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(within(gate).getByRole('button', { name: 'Got it' })).toBeInTheDocument()
  })

  it('explains an unverified publisher alone, and a label alone, in the words for each', async () => {
    localStorage.clear()
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, trust: 'unverified', flags: [] }) })
    const first = render(await SourcePage(params()))
    expect(await screen.findByText('Nobody has reviewed who publishes this source.')).toBeInTheDocument()
    first.unmount()

    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, flags: ['jailbreak'] }) })
    render(await SourcePage(params()))
    expect(await screen.findByText('A reviewer labelled this source Jailbreak.')).toBeInTheDocument()
  })

  it('shows no line for a reviewed, unflagged source', async () => {
    localStorage.clear()
    const view = render(await SourcePage(params()))
    await screen.findByRole('heading', { level: 1, name: SOURCE.name })

    expect(view.container.querySelector('[data-slot="notice-gate"]')).toBeNull()
  })

  it('puts no store control on the page: the store is the sidebar’s, a cookie the server reads (ADR 0043)', async () => {
    const view = render(await SourcePage(params()))

    expect(view.container.querySelector('[data-slot="source-store-switch"]')).toBeNull()
    expect(screen.queryByRole('group', { name: 'Store' })).toBeNull()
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

  it('describes the publisher in their own words, clamped as the product page clamps its description', async () => {
    const view = render(await SourcePage(params()))
    const description = view.container.querySelector('[data-slot="source-description"]')

    expect(description?.textContent).toMatch(/A small source of emulators/)
    expect(description).toHaveClass('lg:w-2/3')
    expect(screen.queryByRole('region', { name: 'About' })).not.toBeInTheDocument()
  })

  it('shelves the news when the source has any', async () => {
    render(await SourcePage(params()))
    const news = within(screen.getByRole('region', { name: 'News' }))

    expect(news.getByText('Delta 1.7 brings Nintendo DS support')).toBeInTheDocument()
    expect(news.getByRole('link', { name: /^See All/ })).toHaveAttribute('href', `/sources/${SLUG}/news`)
  })

  // The page is kept until the next deployment, so its clock is the index's (ADR 0048).
  it('calls an item pinned by when the catalogue was indexed, not by when the page is rendered', async () => {
    stubCatalog({ news: () => Promise.resolve([{ id: 'x', title: 'X', date: '2026-09-04T00:00:00.000Z' }]) })
    render(await SourcePage(params()))

    expect(within(screen.getByRole('region', { name: 'News' })).getByText('Pinned')).toBeInTheDocument()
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
    expect(apps.getByRole('link', { name: /^See All/ })).toHaveAttribute('href', `/sources/${SLUG}/apps`)
  })

  it("lists the feed, the website and what a reviewer decided under Information, as the product page's grid", async () => {
    render(await SourcePage(params()))
    const information = within(screen.getByRole('region', { name: 'Information' }))
    const terms = information.getAllByRole('term').map((term) => term.textContent)

    expect(terms).toEqual(['Website', 'Trust', 'Status', 'Updated', 'Apps'])
    expect(information.getByRole('link', { name: /example\.invalid/ })).toHaveAttribute('href', SOURCE.website)
    expect(information.getByText('Developer')).toBeInTheDocument()
    expect(information.getByText('Online')).toBeInTheDocument()
    expect(information.getByText('42 apps')).toBeInTheDocument()
    // The feed address, with its copy control, leads the section: the one line a client needs typed in.
    expect(information.getByText(SOURCE.feedUrl)).toBeInTheDocument()
    expect(information.getByRole('button', { name: /Copy the feed address/ })).toBeInTheDocument()
  })

  it('ends with the report link', async () => {
    render(await SourcePage(params()))

    expect(screen.getByRole('link', { name: 'Report this source' })).toHaveAttribute(
      'href',
      expect.stringContaining('issues')
    )
  })

  it('shows the hero and one empty state for a source with nothing in it', async () => {
    stubCatalog({ listings: () => Promise.resolve([]), news: () => Promise.resolve([]) })
    const view = render(await SourcePage(params()))

    expect(heroOf(view).getByRole('heading', { level: 1, name: SOURCE.name })).toBeInTheDocument()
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

describe('the source storefront under a reader’s store (ADR 0043)', () => {
  it('reads the listings for the path’s store and counts them, in the hero, the ribbon and the sidebar', async () => {
    const listings = vi.fn<CatalogRepository['listings']>(() => Promise.resolve([DELTA, CLIP, DOLPHIN]))
    stubCatalog({ listings })

    const view = render(await SourcePage(params(SLUG, 'pal')))

    expect(listings).toHaveBeenCalledWith(SLUG, 'pal')
    // The feed says 42; under a store the count is what the store can install, and the three are what it answered.
    expect(view.container.querySelector('[data-slot="hero-meta"]')).toHaveTextContent('3 apps')
    const terms = within(view.container.querySelector('[data-slot="ribbon"]') as HTMLElement)
      .getAllByRole('term')
      .map((term) => term.textContent)
    expect(terms).toContain('Apps')
    expect(terms).not.toContain('PAL')
    expect(terms).not.toContain('Sideload')
    // The hero's meta line is one string; the sidebar's badge on the source's Apps row is the count alone.
    expect(screen.getByText('3 apps')).toBeInTheDocument()
  })

  it.each([
    ['listings', [DELTA]],
    ['nothing in it', []]
  ] as const)('offers Feather no Add for a source holding a PAL app, with %s', async (_case, listings) => {
    stubCatalog({
      source: () => Promise.resolve({ ...SOURCE, hasPalApp: true }),
      listings: () => Promise.resolve(listings)
    })
    chooseStore('feather')
    const view = render(await SourcePage(params(SLUG, 'feather')))

    expect(view.container.querySelector('[aria-label="Add STiX Apps"]')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add this source anyway' })).toBeNull()
    expect(view.container.querySelector('[data-slot="hero"]')).toHaveTextContent('Not available on Feather')
    expect(screen.getByRole('button', { name: 'Switch to AltStore Classic' })).toBeInTheDocument()
  })

  it('adds the source to LiveContainer from the header, from a phone’s bar and from the empty state', async () => {
    stubCatalog({ listings: () => Promise.resolve([]), news: () => Promise.resolve([]) })
    chooseStore('livecontainer')
    stubScreen({ width: 390, height: 844 })
    const view = render(await SourcePage(params(SLUG, 'livecontainer')))

    const add = `livecontainer://source?url=${encodeURIComponent(SOURCE.feedUrl)}`
    expect(await linksOf(view.container)).toEqual([add, add, add])
  })
})

describe('the room a source page is laid out in', () => {
  it('keeps its body to the measure, which its shelves count on to reach the edges of a wide screen', async () => {
    const view = render(await SourcePage(params()))

    expect(view.container.querySelector('[data-slot="source-detail"]')).toHaveClass('mx-auto', 'max-w-(--measure)')
  })
})
