import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { LABEL_WORDS } from '@altshelf/constants/test-support/catalog'
import BrowsePage from '@/app/[locale]/[store]/(hub)/apps/page'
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

  it('offers a chip per category over the front, each a link into its grouping page, with no "All" and nothing pressed', async () => {
    // apps.apple.com's chips are links to `/grouping/…`; the pressed "All" was a filter state its chips do not have.
    render(await results())
    const chips = within(await screen.findByRole('group', { name: 'Browse by category' }))

    expect(chips.getByRole('link', { name: 'Games' })).toHaveAttribute('href', '/categories/games')
    expect(chips.queryByRole('button')).toBeNull()
    expect(chips.queryByText('All')).toBeNull()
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
          { kind: 'category', category: 'games', listings: TWO },
          { kind: 'category', category: 'other', listings: TWO }
        ])
    })
    render(await results())

    expect(await screen.findByRole('region', { name: 'Games' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Games See all' })).toHaveAttribute('href', '/categories/games')
    expect(screen.queryByRole('region', { name: 'Other' })).toBeNull()
  })

  it('shows the empty state when nothing matched', async () => {
    stubHub(EMPTY)
    render(await results({ q: 'zzz' }), { searchParams: 'q=zzz' })

    expect(await screen.findByText('Nothing matched')).toBeInTheDocument()
  })
})

describe('the browse page shell', () => {
  it("starts its body 11px under the title from lg and 3 below it, so the chips sit where the App Store's Apps page puts them", async () => {
    const view = render(await BrowsePage(page()))

    const body = view.container.querySelector('[data-slot="browse-body"]')
    // apps.apple.com: the chips 3px under the title box on a phone, 12 from lg.
    expect(body).toHaveClass('pt-0.75', 'lg:pt-2.75', 'px-6.25', 'lg:px-10')
    expect(body).not.toHaveClass('sm:pt-6', 'lg:pt-3')
    expect(body).not.toHaveClass('lg:pt-4')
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
    expect(featured.querySelector('[data-slot="hero-card"]')).toHaveClass('rounded-none', 'sm:rounded-xl')
    expect(featured.querySelector('[data-slot="hero-card-ground"]')).toHaveClass('lg:aspect-[1100/540]')
    // The ambient background sits behind the page's top, outside the strip; the old glow is gone.
    expect(view.container.querySelector('[data-slot="ambient"]')).not.toBeNull()
    expect(view.container.querySelector('[data-slot="shelf"] [data-slot="ambient"]')).toBeNull()
    expect(view.container.querySelector('[data-slot="ambient-glow"]')).toBeNull()
    expect(view.container.querySelector('[data-slot="shelf-dots"]')).not.toBeNull()
    expect(screen.getByRole('group', { name: 'New and updated' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Top sources' })).toBeInTheDocument()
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
    expect(stack).toHaveClass('gap-8', 'sm:gap-7.5', 'sm:pt-1.5')
    expect(stack).not.toHaveClass('lg:gap-10')
    // The Apps and grouping dumps both put the next shelf's title 45 under the card: 15 here and the 30 between.
    expect(view.container.querySelector('[data-slot="hero-carousel"]')).toHaveClass('sm:pb-3.75')
    // The carousel's strip is the App Store's: full-bleed on a phone with 10 between cards, 20 from lg.
    const strip = view.container.querySelector('[data-slot="hero-carousel"] [data-slot="shelf-list"]')
    expect(strip).toHaveClass('px-0', 'sm:px-6.25', 'shelf-gap-2.5', 'lg:shelf-gap-5')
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

  it("lays the results out as apps.apple.com's search cards, three across from lg, each saying View (2026-09-07)", async () => {
    const view = render(await results({ q: 'delta' }), { searchParams: 'q=delta' })
    await screen.findByRole('link', { name: /Delta/ })

    expect(view.container.querySelector('[data-slot="search-results-list"]')).toHaveClass('lg:grid-cols-3')
    expect(view.container.querySelector('[data-slot="search-card"]')).not.toBeNull()
    expect(view.container.querySelector('[data-slot="search-card"] [data-slot="lockup-action"]')).toHaveTextContent(
      'View'
    )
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
    // The search dump: the grid 16 under the title box from lg and 8 below it, which is the body's 11 and 3 and this.
    expect(view.container.querySelector('[data-slot="search-results"]')).toHaveClass('pt-1.25')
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
    const view = render(await results(), { searchParams: '' })
    const row = await screen.findByRole('group', { name: 'Browse by category' })

    // 15px above and below for the small shadow at every width; under the gutter below lg, and the strip's 15px
    // bleed from lg, as every other strip on the page.
    expect(row).toHaveClass(
      'overflow-x-auto',
      '-my-3.75',
      'py-3.75',
      '-mx-6.25',
      'px-6.25',
      'lg:-mx-3.75',
      'lg:px-3.75'
    )
    expect(row).not.toHaveClass('lg:mx-0', 'lg:px-0')
    expect(view.container.querySelector('[data-slot="category-chip"]')).toHaveClass('shadow-sm')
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

  it('offers none when the first page is the whole answer', async () => {
    stubHub({ search: () => Promise.resolve({ listings: TWO, total: 2, nextOffset: null }) })
    render(await results({ q: 'a' }), { searchParams: 'q=a' })
    await screen.findByRole('link', { name: /Alpha/ })

    expect(screen.queryByRole('button', { name: 'Show more' })).toBeNull()
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})

describe('the Apps page’s clock (ADR 0048)', () => {
  it('calls an item pinned by when the catalogue was indexed, not by when the page is rendered', async () => {
    stubHub({ news: () => Promise.resolve([{ ...NEWS[0]!, date: '2026-09-04T00:00:00.000Z' }]) })
    render(await results())

    expect(await screen.findByText('Pinned')).toBeInTheDocument()
  })
})
