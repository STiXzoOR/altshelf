import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { useQueryState } from 'nuqs'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import type { SearchResponse } from '@/lib/api/search-schema'
import { toApiListing } from '@/lib/api/views'
import { Browse } from '@/modules/hub/browse'
import { getQueryClient } from '@/modules/hub/query-client'
import { ResultsTitle } from '@/modules/hub/results-title'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** What the results say while a request runs and after one fails. What they say over an answer is the page's test. */
const answer = (over: Partial<SearchResponse> = {}): SearchResponse => ({
  results: [toApiListing(DELTA)],
  total: 1,
  nextOffset: null,
  loose: false,
  sources: [],
  sourcesTotal: 0,
  ...over
})

const NOTHING = answer({ results: [], total: 0 })

let respond: (q: string) => Response | Promise<Response>
const server = setupServer(
  http.get('/api/v1/search', (info) => respond(new URL(info.request.url).searchParams.get('q') ?? ''))
)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  stubMatchMediaAtWidth(1280)
  getQueryClient().clear()
})
afterEach(() => {
  vi.restoreAllMocks()
})
afterAll(() => server.close())

interface CorrectProps {
  to: string
}

/** Changes the address, as the field in the sidebar does. */
function Correct(props: CorrectProps) {
  const [, setQuery] = useQueryState('q')
  return (
    <button type='button' onClick={() => void setQuery(props.to)}>
      Correct it
    </button>
  )
}

const show = (q: string, to = 'delta') =>
  render(
    <>
      <h1>
        <ResultsTitle query={q} />
      </h1>
      <Browse store='all' />
      <Correct to={to} />
    </>,
    { searchParams: `q=${q}` }
  )

const correct = () => userEvent.click(screen.getByRole('button', { name: 'Correct it' }))
const busy = () => document.querySelector('[data-slot="browse"]')?.getAttribute('aria-busy')

describe('the results, before an answer', () => {
  it('claims nothing about a word while the first request for it runs', async () => {
    respond = async () => {
      await delay('infinite')
      return HttpResponse.json(NOTHING)
    }
    show('delta')

    await waitFor(() => expect(busy()).toBe('true'))
    expect(screen.queryByText(/Nothing for/)).toBeNull()
  })

  it('keeps what it said of the last word, about the last word, until the next has its answer', async () => {
    let release = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    respond = async (q) => {
      if (q === 'delta') {
        await held
      }
      return HttpResponse.json(q === 'delta' ? answer() : answer({ loose: true }))
    }
    show('delda')
    expect(await screen.findByText('Nothing for “delda”')).toBeInTheDocument()
    expect(busy()).toBe('false')
    await correct()

    await waitFor(() => expect(busy()).toBe('true'))
    expect(screen.getByText('Nothing for “delda”')).toBeInTheDocument()
    expect(screen.queryByText('Nothing for “delta”')).toBeNull()

    await act(async () => release())
    await waitFor(() => expect(screen.queryByText(/Nothing for/)).toBeNull())
    expect(screen.getByRole('link', { name: /Delta/ })).toBeInTheDocument()
    expect(busy()).toBe('false')
  })
})

describe('the results, after a failure', () => {
  it.each([429, 500])('says after a %i that the search could not be reached, and tries again', async (status) => {
    respond = () => new HttpResponse(null, { status })
    show('delta')

    expect(await screen.findByText('The search couldn’t be reached')).toBeInTheDocument()
    expect(screen.queryByText(/Nothing for/)).toBeNull()
    expect(screen.queryByRole('link', { name: 'Submit a source' })).toBeNull()

    respond = () => HttpResponse.json(answer())
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByRole('link', { name: /Delta/ })).toBeInTheDocument()
  })

  it('keeps the block and the focus while it tries again, with the button marked busy', async () => {
    respond = () => new HttpResponse(null, { status: 429 })
    show('delta')
    const button = await screen.findByRole('button', { name: 'Try again' })
    let asked = 0
    let release = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    respond = async () => {
      asked++
      await held
      return HttpResponse.json(answer())
    }
    await userEvent.click(button)
    await waitFor(() => expect(asked).toBe(1))

    expect(screen.getByRole('button', { name: 'Try again' })).toBe(button)
    expect(button).toHaveAttribute('aria-busy', 'true')
    expect(button).toHaveFocus()
    await userEvent.click(button)
    expect(asked).toBe(1)

    await act(async () => release())
    expect(await screen.findByRole('link', { name: /Delta/ })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull()
  })

  it('does not leave the last word’s apps under a word whose request failed', async () => {
    respond = (q) => (q === 'delta' ? HttpResponse.json(answer()) : HttpResponse.error())
    show('delta', 'deltaxyz')
    await screen.findByRole('link', { name: /Delta/ })
    await correct()

    expect(await screen.findByText('The search couldn’t be reached')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Delta/ })).toBeNull()
  })

  it('says without a network that the reader is offline', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    respond = () => HttpResponse.error()
    show('delta')

    expect(await screen.findByText('You’re offline')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
    expect(screen.queryByText(/Nothing for/)).toBeNull()
  })
})

describe('the title, of the page and of the tab', () => {
  const titled = async (title: string) => {
    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title))
    expect(document.title).toBe(`${title} · AltShelf`)
  }

  it('follows the words the results answer, and not the ones still asked about', async () => {
    let release = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    respond = async (q) => {
      if (q === 'delta') {
        await held
      }
      return HttpResponse.json(answer())
    }
    show('del')
    await screen.findByRole('link', { name: /Delta/ })
    await titled('Results for “del”')

    await correct()
    await waitFor(() => expect(busy()).toBe('true'))
    await titled('Results for “del”')

    await act(async () => release())
    await titled('Results for “delta”')
  })

  it('names no words where the search was not answered', async () => {
    respond = (q) => (q === 'delta' ? HttpResponse.json(answer()) : new HttpResponse(null, { status: 429 }))
    show('delta', 'deltaxyz')
    await titled('Results for “delta”')
    await correct()

    await screen.findByText('The search couldn’t be reached')
    await titled('Search')
  })

  it('is the page’s own with nothing asked for', async () => {
    show('')
    await titled('Apps')
  })
})
