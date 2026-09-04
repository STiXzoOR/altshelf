import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import BrowsePage from '@/app/[locale]/(hub)/apps/page'
import { SearchResults } from '@/modules/hub/search-results'
import { EMPTY, resetHub, stubHub } from '../../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const fetchSpy = vi.spyOn(globalThis, 'fetch')

const page = (search: Record<string, string> = {}) => ({
  params: Promise.resolve({ locale: 'en-GB' }),
  searchParams: Promise.resolve(search)
})

const TWO = [
  { app: { bundleId: 'com.a', name: 'Alpha', screenshots: [] }, kinds: ['ipa'] as const },
  { app: { bundleId: 'com.b', name: 'Bravo', screenshots: [] }, kinds: ['pal'] as const }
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
    render(await BrowsePage(page({ q: 'delta' })), { searchParams: 'q=delta' })

    // The results stream in under `Suspense`: reading the query string above it would stop the whole route
    // prerendering, so the shell arrives first and this waits for the part that depends on the URL.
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
    render(await BrowsePage(page({ q: 'x', category: 'games', sort: 'recent' })), {
      searchParams: 'q=x&category=games&sort=recent'
    })
    await screen.findByRole('status')

    expect(asked).toBe('games/recent')
  })

  it('offers a chip per category, with an "All" position', async () => {
    render(await BrowsePage(page()))
    // Scoped to the chips: the sidebar's store switch also offers "All", and an unscoped query would pass for
    // the wrong control.
    const chips = within(await screen.findByRole('group', { name: 'Browse by category' }))

    expect(chips.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
    expect(chips.getByRole('button', { name: 'Games' })).toBeInTheDocument()
  })

  it('shows the empty state when nothing matched', async () => {
    stubHub(EMPTY)
    render(await BrowsePage(page({ q: 'zzz' })), { searchParams: 'q=zzz' })

    expect(await screen.findByText('Nothing matched')).toBeInTheDocument()
  })
})

describe('the results list', () => {
  it('announces the result count politely', () => {
    // §7.11: a filter that changes a list silently is a filter a screen-reader user cannot use.
    render(
      <SearchResults results={TWO} countLabel='2 apps' getLabel='Get' emptyTitle='x' emptyBody='y' revealLabel='Show' />
    )

    expect(screen.getByRole('status')).toHaveTextContent('2 apps')
  })

  it('keeps the previous page visible while the next query is in flight', () => {
    // keepPreviousData, §7.4. Without it every keystroke empties the list and the page jumps.
    const view = render(
      <SearchResults results={TWO} countLabel='2 apps' getLabel='Get' emptyTitle='x' emptyBody='y' revealLabel='Show' />
    )
    view.rerender(
      <SearchResults
        results={TWO}
        countLabel='2 apps'
        getLabel='Get'
        emptyTitle='x'
        emptyBody='y'
        revealLabel='Show'
        pending
      />
    )

    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('has no axe violations', async () => {
    const view = render(
      <SearchResults results={TWO} countLabel='2 apps' getLabel='Get' emptyTitle='x' emptyBody='y' revealLabel='Show' />
    )
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
