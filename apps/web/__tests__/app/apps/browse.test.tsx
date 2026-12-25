import { act, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA, FRINGE, LABEL_WORDS, STIX } from '@altshelf/constants/test-support/catalog'
import BrowsePage from '@/app/[locale]/[store]/(hub)/apps/page'
import type { SearchQuery } from '@/data/hub-types'
import { BrowseResults } from '@/modules/hub/browse-results'
import { SearchResults } from '@/modules/hub/search-results'
import type { StoreFilter } from '@/modules/shell/preferences'
import { EMPTY, NEWS, resetHub, stubHub } from '../../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const fetchSpy = vi.spyOn(globalThis, 'fetch')

const page = (search: Record<string, string> = {}) => ({
  params: Promise.resolve({ locale: 'en-GB', store: 'all' }),
  searchParams: Promise.resolve(search)
})

/**
 * The results, rendered directly.
 *
 * The page puts them inside `<Suspense>` so the route can be a static shell, and jsdom has no server renderer —
 * an async component there is an async *client* component, which React refuses. Awaiting the component and
 * rendering what it returns is the same tree without the boundary.
 */
const results = async (search: Record<string, string> = {}, store: StoreFilter = 'all') =>
  BrowseResults({ searchParams: Promise.resolve(search), store })

const TWO = [
  { app: { bundleId: 'com.a', name: 'Alpha', labels: [], screenshots: [] }, kinds: ['ipa'] as const },
  { app: { bundleId: 'com.b', name: 'Bravo', labels: [], screenshots: [] }, kinds: ['pal'] as const }
]

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
  fetchSpy.mockClear()
})

afterEach(() => {
  resetHub()
})

describe('/apps', () => {
  it('server-renders the first page from the URL, with no client fetch', async () => {
    render(await results({ q: 'delta' }), { searchParams: 'q=delta' })

    expect(await screen.findByRole('link', { name: /Delta/ })).toBeInTheDocument()
    // The server already put this page in the query cache. A fetch here is the first view paying for what it
    // was handed.
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('reads the filters out of the URL rather than resetting them', async () => {
    let asked = ''
    stubHub({
      search: async (query) => {
        asked = `${query.category ?? ''}/${query.sort ?? ''}`
        return { listings: [], total: 0, nextOffset: null }
      }
    })
    render(await results({ q: 'x', category: 'games', sort: 'recent' }), {
      searchParams: 'q=x&category=games&sort=recent'
    })
    await screen.findByRole('status')

    expect(asked).toBe('games/recent')
  })

  it('leaves games to Games while nothing is searched and no category is chosen, on the server and in the browser', async () => {
    const asked: SearchQuery[] = []
    stubHub({
      search: (query) => {
        asked.push(query)
        return Promise.resolve({ listings: TWO, total: 2, nextOffset: null })
      }
    })
    for (const search of [{ sort: 'recent' }, { trust: 'official' }, { q: 'delta' }, { category: 'games' }]) {
      const view = render(await results(search), { searchParams: new URLSearchParams(search).toString() })
      await screen.findByRole('link', { name: /Alpha/ })
      view.unmount()
    }

    expect(asked.map((query) => query.except)).toEqual(['games', 'games', undefined, undefined])
    // The island asked for the same page the server had put in its cache.
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('has no games, and its chips and tiles hide categories under CATEGORY_MINIMUM_APPS', async () => {
    const view = render(await results(), { device: 'phone' })
    const chips = within(await screen.findByRole('group', { name: 'Browse by category' }))
    const tiles = within(screen.getByRole('region', { name: 'Categories' }))

    // Games has seven apps and a page of its own; Lifestyle has five, and six fill a shelf.
    for (const list of [chips, tiles]) {
      expect(list.getAllByRole('link').map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
        ['Utilities', '/categories/utilities']
      ])
    }
    expect(chips.queryByRole('button')).toBeNull()
    expect(view.container.querySelector('a[href*="Delta"]')).toBeNull()
    expect(screen.getByRole('group', { name: 'New and updated' }).querySelector('a[href*="Clip"]')).not.toBeNull()
  })

  it('puts the chips below the hero, and draws none on a desktop, whose sidebar lists the categories', async () => {
    const view = render(await results(), { device: 'phone' })
    const hero = view.container.querySelector('[data-slot="hero-carousel"]') as Element
    const chips = view.container.querySelector('[data-slot="category-chips"]') as Element

    expect(hero.nextElementSibling).toBe(chips)
    expect(chips).toHaveClass('desktop:hidden')
  })

  it('lets a shelf that skips its paint run to the screen’s edge, because what skips it also clips', async () => {
    const view = render(await results())
    const sections = view.container.querySelectorAll('[data-slot="apps-front"] > section:not([data-slot])')

    expect(sections.length).toBeGreaterThan(3)
    for (const section of sections) {
      expect(section).toHaveClass('[content-visibility:auto]', 'bleed')
    }
  })

  it('ranks what the most sources carry', async () => {
    render(await results())
    const popular = await screen.findByRole('group', { name: 'Carried by the most sources' })

    expect(popular.querySelector('[data-slot="lockup-rank"]')).toHaveTextContent('1')
  })

  it('shows no chips over the results, as the App Store shows none over a search', async () => {
    render(await results({ q: 'delta' }), { searchParams: 'q=delta' })
    await screen.findByRole('link', { name: /Delta/ })

    expect(screen.queryByRole('group', { name: 'Browse by category' })).toBeNull()
  })

  it("leaves the Other shelf off the front, which the App Store would never show, and sends a category's See all to its page", async () => {
    stubHub({
      shelves: () =>
        Promise.resolve([
          { kind: 'featured', listings: [] },
          { kind: 'recent', listings: [] },
          { kind: 'popular', listings: [] },
          { kind: 'category', category: 'other', listings: TWO },
          { kind: 'category', category: 'utilities', listings: TWO },
          { kind: 'category', category: 'social', listings: TWO },
          { kind: 'category', category: 'entertainment', listings: TWO },
          { kind: 'category', category: 'lifestyle', listings: TWO }
        ])
    })
    render(await results())

    expect(await screen.findByRole('region', { name: 'Utilities' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'See All Utilities' })).toHaveAttribute('href', '/categories/utilities')
    expect(screen.queryByRole('region', { name: 'Other' })).toBeNull()
    // The three largest that have a name.
    expect(screen.getByRole('region', { name: 'Entertainment' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Lifestyle' })).toBeNull()
  })

  it('shows the empty state when nothing matched', async () => {
    stubHub(EMPTY)
    render(await results({ q: 'zzz' }), { searchParams: 'q=zzz' })

    expect(await screen.findByText('Nothing for “zzz”')).toBeInTheDocument()
  })

  it('says nothing matched where it was the filters and no words', async () => {
    stubHub(EMPTY)
    render(await results({ trust: 'official' }), { searchParams: 'trust=official' })

    expect(await screen.findByText('Nothing matched')).toBeInTheDocument()
  })
})

describe('the browse page shell', () => {
  it('leaves the room under the title to what stands there, so the hero sits 16px under it on every device, as approved', async () => {
    const view = render(await BrowsePage(page()))

    const body = view.container.querySelector('[data-slot="browse-body"]')
    expect(body).toHaveClass('px-(--gutter)')
    expect(body?.className).not.toMatch(/\bpt-/)
    // The title's own 11 and these 5.
    expect(view.container.querySelector('[data-slot="apps-front"]')).toHaveClass('pt-1.25')
    expect(view.container.querySelector('[data-slot="apps-front"]')?.className).not.toMatch(/:pt-/)
  })

  it('prerenders its heading without reading the query string', async () => {
    // The shell is what §7.2 makes static: it must render with no catalogue behind it at all.
    render(await BrowsePage(page()))

    expect(screen.getByRole('heading', { level: 1, name: 'Apps' })).toBeInTheDocument()
  })
})

describe('the results list', () => {
  it('announces the result count politely', () => {
    // §7.11: a filter that changes a list silently is a filter a screen-reader user cannot use.
    render(
      <SearchResults
        results={TWO}
        countLabel='2 apps'
        getLabel='Get'
        emptyTitle='x'
        emptyBody='y'
        labelWords={LABEL_WORDS}
        revealLabel='Show'
      />
    )

    expect(screen.getByRole('status')).toHaveTextContent('2 apps')
  })

  it('keeps the previous page visible while the next query is in flight', () => {
    // keepPreviousData, §7.4. Without it every keystroke empties the list and the page jumps.
    const view = render(
      <SearchResults
        results={TWO}
        countLabel='2 apps'
        getLabel='Get'
        emptyTitle='x'
        emptyBody='y'
        labelWords={LABEL_WORDS}
        revealLabel='Show'
      />
    )
    view.rerender(
      <SearchResults
        results={TWO}
        countLabel='2 apps'
        getLabel='Get'
        emptyTitle='x'
        emptyBody='y'
        labelWords={LABEL_WORDS}
        revealLabel='Show'
        pending
      />
    )

    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('keeps every row inside its column, so a phone never scrolls sideways to reach a Get pill', async () => {
    // The grid's implicit column sizes to its item's minimum, and a row's minimum is its longest unbroken line;
    // the wrapper each row sits in has to allow the column to shrink or the rows run past the screen.
    render(await results({ q: 'delta' }), { searchParams: 'q=delta' })
    const row = (await screen.findAllByRole('listitem'))[0]

    expect(row).toHaveClass('min-w-0')
  })

  it('has no axe violations', async () => {
    const view = render(
      <SearchResults
        results={TWO}
        countLabel='2 apps'
        getLabel='Get'
        emptyTitle='x'
        emptyBody='y'
        labelWords={LABEL_WORDS}
        revealLabel='Show'
      />
    )
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

/** §20.8: the Apps tab is `apps.apple.com`'s Apps page until the reader asks for something. */
describe('an empty query', () => {
  it("shows the App Store's Apps page — the hero carousel under its glow, the lockup shelves, the top sources, the news — with no search and no fetch", async () => {
    let searched = false
    stubHub({
      search: async () => {
        searched = true
        return { listings: [], total: 0, nextOffset: null }
      }
    })
    const view = render(await results(), { searchParams: '' })

    const featured = await screen.findByRole('group', { name: 'Featured' })
    expect(featured.querySelector('[data-slot="editorial-card"]')).toHaveAttribute('data-variant', 'expanded')
    // The ambient background sits behind the page's top, outside the strip; the old glow is gone.
    expect(view.container.querySelector('[data-slot="ambient"]')).not.toBeNull()
    expect(view.container.querySelector('[data-slot="shelf"] [data-slot="ambient"]')).toBeNull()
    expect(view.container.querySelector('[data-slot="ambient-glow"]')).toBeNull()
    expect(view.container.querySelector('[data-slot="shelf-dots"]')).not.toBeNull()
    expect(screen.getByRole('group', { name: 'New and updated' })).toBeInTheDocument()
    // They are in the order AltShelf offers them, which is no ranking.
    const sources = screen.getByRole('group', { name: 'Sources to start with' })
    expect(sources.querySelector('[data-slot="source-card"]')).not.toBeNull()
    expect(sources.querySelector('[data-slot$="-rank"]')).toBeNull()
    expect(
      screen.getByRole('group', { name: 'What’s happening' }).querySelector('[data-slot="news-card"]')
    ).not.toBeNull()
    expect(view.container.querySelector('[data-slot="search-results-list"]')).toBeNull()
    expect(searched).toBe(false)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it("spaces the front's sections by the App Store's 30px from sm, and 45 after the hero", async () => {
    const view = render(await results(), { searchParams: '' })
    await screen.findByRole('group', { name: 'Featured' })

    const stack = view.container.querySelector('[data-slot="apps-front"]')
    expect(stack).toHaveClass('gap-8', 'sm:gap-7.5')
    expect(stack).not.toHaveClass('lg:gap-10')
    // The Apps and grouping dumps both put the next shelf's title 45 under the card: 15 here and the 30 between.
    expect(view.container.querySelector('[data-slot="hero-carousel"]')).toHaveClass('sm:pb-3.75')
    // The strip keeps the gutter on a phone, as every other does, with 16 between cards.
    const strip = view.container.querySelector('[data-slot="hero-carousel"] [data-slot="shelf-list"]')
    expect(strip).toHaveClass('bleed', 'shelf-gap-4')
  })

  it('shows the list instead the moment the reader asks for a sort, a category or a word', async () => {
    const view = render(await results({ sort: 'recent' }), { searchParams: 'sort=recent' })

    expect(await screen.findByRole('link', { name: /Delta/ })).toHaveAttribute('href', '/apps/com.rileytestut.Delta')
    expect(view.container.querySelector('[data-slot="apps-front"]')).toBeNull()
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})

describe('the App Store anatomy', () => {
  it("keeps 20px between lockups in the results grid from lg, as the App Store's room does, and 24 between rows", async () => {
    const view = render(await results({ sort: 'recent' }), { searchParams: 'sort=recent' })
    await screen.findByRole('link', { name: /Delta/ })

    // The search dump: 24 × 20 at 1440, one column at 24 below lg.
    const grid = view.container.querySelector('[data-slot="search-results-list"]')
    expect(grid).toHaveClass('grid-cols-1', 'gap-y-6', 'lg:grid-cols-3', 'lg:gap-x-5')
    expect(grid).not.toHaveClass('lg:gap-x-10', 'sm:grid-cols-2', 'sm:gap-x-6', '2xl:grid-cols-4', 'lg:gap-y-6')
  })

  it("puts no search field in the title: the sidebar's is the search on every width, as on apps.apple.com", async () => {
    const view = render(await BrowsePage(page()))

    expect(view.container.querySelector('[data-slot="page-title"] input')).toBeNull()
    expect(view.container.querySelector('[data-slot="browse-body"] input[type="search"]')).toBeNull()
  })

  it("lays the results out as apps.apple.com's search cards, three across from lg, each with its own Get", async () => {
    const view = render(await results({ q: 'delta' }), { searchParams: 'q=delta' })
    await screen.findByRole('link', { name: /Delta/ })

    expect(view.container.querySelector('[data-slot="search-results-list"]')).toHaveClass('lg:grid-cols-3')
    expect(view.container.querySelector('[data-slot="search-card"]')).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Get Delta' })).toHaveTextContent('Get')
  })

  it("carries a listing's screenshots from the server's first page into its card", async () => {
    const view = render(await results({ q: 'delta' }), { searchParams: 'q=delta' })
    await screen.findByRole('link', { name: /Delta/ })

    expect(view.container.querySelectorAll('[data-slot="search-card-shot"]')).toHaveLength(2)
  })

  it('keeps the count for a screen reader alone, as the App Store shows none', async () => {
    const view = render(await results({ q: 'delta' }), { searchParams: 'q=delta' })
    await screen.findByRole('link', { name: /Delta/ })

    expect(screen.getByRole('status')).toHaveClass('sr-only')
    // The search dump: the grid 16 under the title box from lg and 8 below it.
    expect(view.container.querySelector('[data-slot="search-results"]')).toHaveClass('pt-2', 'lg:pt-4')
  })

  it("names the page for the query, as apps.apple.com's search does, and Apps when there is none", async () => {
    render(await BrowsePage(page({ q: 'delta' })), { searchParams: 'q=delta' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Results for “delta”' })).toBeInTheDocument()
  })

  it('keeps the name Apps for a sort or a category alone', async () => {
    render(await BrowsePage(page({ sort: 'recent' })), { searchParams: 'sort=recent' })
    expect(await screen.findByRole('heading', { level: 1, name: 'Apps' })).toBeInTheDocument()
  })
})

describe('the rows as lockups', () => {
  it('carries the line under the name, as every lockup does', async () => {
    render(await results({ q: 'delta' }), { searchParams: 'q=delta' })

    expect(screen.getByText('Classic games, one app')).toBeInTheDocument()
  })
})

describe('/apps under a reader’s store (ADR 0043)', () => {
  afterEach(() => {
    document.cookie = 'altshelf-store=; path=/; max-age=0'
  })

  it('asks the endpoint for the reader’s store, and the first page from the server is the same key', async () => {
    document.cookie = 'altshelf-store=classic; path=/'
    let asked: string | undefined = 'unset'
    stubHub({
      search: async (query) => {
        asked = query.store
        return { listings: TWO, total: 2, nextOffset: null }
      }
    })

    render(await results({ q: 'delta' }, 'classic'), { searchParams: 'q=delta' })

    expect(await screen.findByRole('link', { name: /Alpha/ })).toBeInTheDocument()
    expect(asked).toBe('classic')
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('ignores a store in the address', async () => {
    let asked: string | undefined = 'unset'
    stubHub({
      search: async (query) => {
        asked = query.store
        return { listings: TWO, total: 2, nextOffset: null }
      }
    })

    render(await results({ q: 'delta', store: 'pal' }), { searchParams: 'q=delta&store=pal' })
    await screen.findByRole('link', { name: /Alpha/ })

    expect(asked).toBeUndefined()
  })
})

describe('the chips row and the shadows in it', () => {
  it('bleeds by the chips’ shadow and the gutter, so a scrolling row clips nothing (2026-09-07)', async () => {
    const view = render(await results(), { searchParams: '', device: 'phone' })
    const row = await screen.findByRole('group', { name: 'Browse by category' })

    // Glass casts its shadow 10px down with a blur of 30; the row runs under the gutter on a phone.
    expect(row).toHaveClass('overflow-x-auto', '-mt-5', 'pt-5', '-mb-10', 'pb-10', '-mx-6.25', 'px-6.25', 'gap-2')
    expect(view.container.querySelector('[data-slot="category-chip"]')).toHaveClass('material-glass')
  })
})

describe('the rest of the results', () => {
  const MORE = {
    results: [{ bundleId: 'com.c', name: 'Charlie', beta: false, labels: [], kinds: ['ipa'], screenshots: [] }],
    total: 3,
    nextOffset: null
  }

  it('offers Show more when the catalogue has more, and appends the next page under the first', async () => {
    const user = userEvent.setup()
    stubHub({ search: () => Promise.resolve({ listings: TWO, total: 3, nextOffset: 2 }) })
    fetchSpy.mockResolvedValueOnce(Response.json(MORE))
    render(await results({ q: 'a' }), { searchParams: 'q=a' })
    await screen.findByRole('link', { name: /Alpha/ })

    await user.click(screen.getByRole('button', { name: 'Show more' }))

    expect(await screen.findByRole('link', { name: /Charlie/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Alpha/ })).toBeInTheDocument()
    expect(String(fetchSpy.mock.calls[0]?.[0])).toContain('offset=2')
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull()
  })

  it('says when the rest did not come, keeps what there is, and asks again from the same button', async () => {
    const user = userEvent.setup()
    stubHub({ search: () => Promise.resolve({ listings: TWO, total: 3, nextOffset: 2 }) })
    // The query asks once more by itself.
    fetchSpy.mockRejectedValueOnce(new Error('gone')).mockRejectedValueOnce(new Error('gone'))
    fetchSpy.mockResolvedValueOnce(Response.json(MORE))
    render(await results({ q: 'a' }), { searchParams: 'q=a' })
    const button = await screen.findByRole('button', { name: 'Show more' })
    await user.click(button)
    // The focus stays on it while it waits.
    expect(button).toHaveFocus()
    expect(button).toBeEnabled()

    expect(await screen.findByText('The search couldn’t be reached', {}, { timeout: 4000 })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Alpha/ })).toBeInTheDocument()
    expect(button).toHaveTextContent('Try again')
    expect(button).toHaveFocus()

    await user.click(button)
    expect(await screen.findByRole('link', { name: /Charlie/ })).toBeInTheDocument()
    expect(screen.queryByText('The search couldn’t be reached')).toBeNull()
  })

  it('says that there is no network, and brings the rest by itself once there is one', async () => {
    const user = userEvent.setup()
    stubHub({ search: () => Promise.resolve({ listings: TWO, total: 3, nextOffset: 2 }) })
    fetchSpy.mockResolvedValueOnce(Response.json(MORE))
    render(await results({ q: 'a' }), { searchParams: 'q=a' })
    const button = await screen.findByRole('button', { name: 'Show more' })
    act(() => void window.dispatchEvent(new Event('offline')))
    try {
      await user.click(button)

      expect(await screen.findByText('You’re offline')).toBeInTheDocument()
      expect(button).toHaveAttribute('aria-busy', 'true')
      expect(button).toHaveFocus()
      expect(fetchSpy).not.toHaveBeenCalled()
    } finally {
      act(() => void window.dispatchEvent(new Event('online')))
    }

    expect(await screen.findByRole('link', { name: /Charlie/ })).toBeInTheDocument()
    expect(screen.queryByText('You’re offline')).toBeNull()
  })

  it('offers none when the first page is the whole answer', async () => {
    stubHub({ search: () => Promise.resolve({ listings: TWO, total: 2, nextOffset: null }) })
    render(await results({ q: 'a' }), { searchParams: 'q=a' })
    await screen.findByRole('link', { name: /Alpha/ })

    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull()
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})

describe('a search that finds nothing', () => {
  const LOOSE = [DELTA, ...TWO]

  it('says so, shows the two closest names and offers to take a source', async () => {
    stubHub({ search: () => Promise.resolve({ listings: LOOSE, total: 40, nextOffset: 24, isLoose: true }) })
    render(await results({ q: 'minecraft' }), { searchParams: 'q=minecraft' })

    expect(await screen.findByText('Nothing for “minecraft”')).toBeInTheDocument()
    expect(screen.getByText('No source we know lists it. Check the spelling, or try a category.')).toBeInTheDocument()
    const closest = within(screen.getByRole('region', { name: 'Closest matches' }))
    expect(closest.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/apps/com.rileytestut.Delta',
      '/apps/com.a'
    ])
    expect(screen.getByRole('link', { name: 'Submit a source' })).toHaveAttribute('href', '/sources?submit=true')
    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull()
    expect(screen.getByRole('status')).toHaveTextContent('No apps, no sources')
  })

  it('has no closest matches where there are none', async () => {
    stubHub(EMPTY)
    render(await results({ q: 'zzz' }), { searchParams: 'q=zzz' })
    await screen.findByText('Nothing for “zzz”')

    expect(screen.queryByRole('region', { name: 'Closest matches' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Submit a source' })).toBeInTheDocument()
  })

  it('shows the sources that match, and no app that is only near', async () => {
    stubHub({
      search: () =>
        Promise.resolve({
          listings: LOOSE,
          total: 3,
          nextOffset: null,
          isLoose: true,
          sources: [STIX],
          sourcesTotal: 1
        })
    })
    render(await results({ q: 'stix' }), { searchParams: 'q=stix' })

    expect(await screen.findByRole('link', { name: /STiX Apps/ })).toHaveAttribute('href', '/sources/stix')
    expect(screen.queryByRole('link', { name: /Delta/ })).toBeNull()
    expect(screen.queryByText(/Nothing for/)).toBeNull()
  })
})

describe('a search that finds apps and sources', () => {
  const BOTH = {
    listings: TWO,
    total: 2,
    nextOffset: null,
    sources: [STIX, FRINGE],
    sourcesTotal: 2
  }

  it('has both under one control that counts them, and shows one kind on a press', async () => {
    const user = userEvent.setup()
    stubHub({ search: () => Promise.resolve(BOTH) })
    const view = render(await results({ q: 'a' }), { searchParams: 'q=a' })
    const show = within(await screen.findByRole('group', { name: 'Show' }))

    expect(show.getAllByRole('button').map((option) => option.textContent)).toEqual(['All', 'Apps · 2', 'Sources · 2'])
    expect(screen.getByRole('status')).toHaveTextContent('2 apps, 2 sources')
    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])

    await user.click(show.getByRole('button', { name: 'Sources · 2' }))
    expect(screen.queryByRole('region', { name: 'Apps' })).toBeNull()
    expect(within(screen.getByRole('region', { name: 'Sources' })).getAllByRole('link')).toHaveLength(2)

    await user.click(show.getByRole('button', { name: 'Apps · 2' }))
    expect(screen.queryByRole('region', { name: 'Sources' })).toBeNull()
    expect(screen.getByRole('link', { name: /Alpha/ })).toBeInTheDocument()
  })

  it('has the chosen kind in the address, so the way back from a result finds it', async () => {
    stubHub({ search: () => Promise.resolve(BOTH) })
    render(await results({ q: 'a', show: 'sources' }), { searchParams: 'q=a&show=sources' })
    const show = within(await screen.findByRole('group', { name: 'Show' }))

    expect(show.getByRole('button', { name: 'Sources · 2' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.queryByRole('region', { name: 'Apps' })).toBeNull()
  })

  it('has a Get beside each app that a store is known for, and an Add beside each source', async () => {
    const orphan = { app: { bundleId: 'com.none', name: 'Orphan', labels: [], screenshots: [] }, kinds: [] }
    stubHub({ search: () => Promise.resolve({ ...BOTH, listings: [...TWO, orphan], total: 3 }) })
    const view = render(await results({ q: 'a' }), { searchParams: 'q=a' })
    const apps = within(await screen.findByRole('region', { name: 'Apps' }))
    const sources = within(screen.getByRole('region', { name: 'Sources' }))

    expect(apps.getAllByRole('button').map((button) => button.textContent)).toEqual(['Get', 'Get'])
    expect(apps.queryByRole('button', { name: 'Get Orphan' })).toBeNull()
    expect(sources.getByRole('button', { name: `Add ${STIX.name}` })).toHaveTextContent('Add')
    expect(sources.getByRole('button', { name: `Add ${FRINGE.name}` }).closest('a')).toBeNull()
    expect(view.container).not.toHaveTextContent('View')
    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })

  it('leads to every source where it found more than it shows', async () => {
    stubHub({ search: () => Promise.resolve({ ...BOTH, sourcesTotal: 225 }) })
    render(await results({ q: 's' }), { searchParams: 'q=s' })
    const sources = within(await screen.findByRole('region', { name: 'Sources' }))

    expect(sources.getByRole('link', { name: 'Browse every source' })).toHaveAttribute('href', '/sources')
  })

  it('has no control where there is one kind to show', async () => {
    render(await results({ q: 'delta' }), { searchParams: 'q=delta' })
    await screen.findByRole('link', { name: /Delta/ })

    expect(screen.queryByRole('group', { name: 'Show' })).toBeNull()
  })
})

describe('the results on a phone, which has no sidebar to search in', () => {
  it('have the field over them with what was searched, and light Search', async () => {
    render(await BrowsePage(page({ q: 'delta' })), { searchParams: 'q=delta', device: 'phone' })
    const main = within(screen.getByRole('main'))

    expect(main.getByRole('searchbox', { name: 'Search apps and sources' })).toHaveValue('delta')
    expect(main.getByRole('search')).toHaveClass('desktop:hidden')
    expect(
      within(screen.getByRole('navigation', { name: 'Tabs' })).getByRole('link', { name: 'Search' })
    ).toHaveAttribute('aria-current', 'page')
  })
})
