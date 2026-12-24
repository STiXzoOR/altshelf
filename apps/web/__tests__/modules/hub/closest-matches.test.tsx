import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import type { Listing } from '@altshelf/constants/catalog'
import { CLIP, DELTA, DELTA_BETA } from '@altshelf/constants/test-support/catalog'
import { toApiListing } from '@/lib/api/views'
import { ClosestMatches, wordsOf } from '@/modules/hub/closest-matches'
import { getQueryClient } from '@/modules/hub/query-client'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/** What the catalogue has that is closest to an address nobody has. */
const asked = vi.fn<(address: URL) => void>()
const answers: { listings: Listing[] } = { listings: [DELTA, DELTA_BETA] }

const server = setupServer(
  http.get('*/api/v1/search', ({ request }) => {
    asked(new URL(request.url))
    return HttpResponse.json({
      results: answers.listings.map(toApiListing),
      total: answers.listings.length,
      nextOffset: null
    })
  })
)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => {
  server.resetHandlers()
  asked.mockClear()
  answers.listings = [DELTA, DELTA_BETA]
  getQueryClient().clear()
})
afterAll(() => server.close())

describe('the words an address asks for', () => {
  it.each([
    ['/apps/delta', 'delta'],
    ['/sources/some-old-source/', 'some old source'],
    ['/apps/com.rileytestut.Delta', 'Delta'],
    ['/apps/Pok%C3%A9mon_go', 'Pokémon go'],
    // Too short to be a name by itself.
    ['/apps/com.example.x', 'com.example.x'],
    // Not an address that can be read, and no reason to fail.
    ['/apps/%E0%A4%A', '%E0%A4%A'],
    // Our own words for a part of the site say nothing of what was looked for.
    ['/apps/com.rileytestut.Delta/versions', 'Delta'],
    ['/sources/gone-source/news', 'gone source'],
    ['/news', ''],
    // As an old site wrote its pages.
    ['/apps/delta.html', 'delta'],
    ['/', '']
  ])('%s: %s', (pathname, words) => {
    expect(wordsOf(pathname)).toBe(words)
  })
})

describe('a long address', () => {
  it('is cut to what a name can be, and not inside a letter', () => {
    expect([...wordsOf(`/apps/${'é'.repeat(4000)}`)]).toHaveLength(60)
    expect(wordsOf(`/${encodeURIComponent('😀'.repeat(100))}`)).toBe('😀'.repeat(60))
  })
})

describe('ClosestMatches', () => {
  it('asks once, for what the chosen store installs', async () => {
    document.cookie = 'altshelf-store=pal; path=/'
    render(<ClosestMatches label='Closest matches' />, { pathname: '/apps/delta' })
    await screen.findByRole('region', { name: 'Closest matches' })

    expect(asked).toHaveBeenCalledOnce()
    expect(asked.mock.calls[0]?.[0].searchParams.get('store')).toBe('pal')
    document.cookie = 'altshelf-store=; path=/; max-age=0'
  })

  it('never offers a mature app, and still offers two', async () => {
    const mature: Listing = { ...CLIP, app: { ...CLIP.app, labels: ['mature'], sensitive: true } }
    answers.listings = [mature, DELTA, DELTA_BETA]
    render(<ClosestMatches label='Closest matches' />, { pathname: '/apps/delta' })
    const matches = await screen.findByRole('region', { name: 'Closest matches' })

    expect(
      within(matches)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'))
    ).toEqual([`/apps/${DELTA.app.bundleId}`, `/apps/${DELTA_BETA.app.bundleId}`])
  })

  it('shows two apps for the last part of the address, each with its Get and a link to its page', async () => {
    render(<ClosestMatches label='Closest matches' />, { pathname: '/apps/com.rileytestut.Delta' })

    const matches = await screen.findByRole('region', { name: 'Closest matches' })
    expect(within(matches).getByRole('heading', { level: 2, name: 'Closest matches' })).toBeInTheDocument()
    const links = within(matches).getAllByRole('link')
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      `/apps/${DELTA.app.bundleId}`,
      `/apps/${DELTA_BETA.app.bundleId}`
    ])
    expect(within(matches).getAllByRole('button', { name: /^Get/ })).toHaveLength(2)
    expect(asked.mock.calls[0]?.[0].searchParams.get('q')).toBe('Delta')
  })

  it('shows nothing when nothing is close, and says nothing about it', async () => {
    answers.listings = []
    const view = render(<ClosestMatches label='Closest matches' />, { pathname: '/apps/nothing-like-it' })

    await waitFor(() => expect(asked).toHaveBeenCalledOnce())
    expect(view.container.querySelector('[data-slot="closest-matches"]')).toBeNull()
  })

  it('shows nothing when the search cannot be asked', async () => {
    const failed = vi.fn<() => void>()
    server.use(
      http.get('*/api/v1/search', () => {
        failed()
        return HttpResponse.json({}, { status: 500 })
      })
    )
    const view = render(<ClosestMatches label='Closest matches' />, { pathname: '/apps/delta' })

    await waitFor(() => expect(failed).toHaveBeenCalled())
    expect(view.container.querySelector('[data-slot="closest-matches"]')).toBeNull()
  })

  it('asks nothing for an address with no words in it, which would be the whole catalogue', () => {
    render(<ClosestMatches label='Closest matches' />, { pathname: '/' })

    expect(asked).not.toHaveBeenCalled()
  })

  it('has no axe violations', async () => {
    const view = render(<ClosestMatches label='Closest matches' />, { pathname: '/apps/delta' })
    await screen.findByRole('region', { name: 'Closest matches' })

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
