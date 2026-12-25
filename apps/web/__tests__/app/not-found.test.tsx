import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import Unknown, { metadata } from '@/app/[locale]/[store]/(hub)/[...rest]/page'
import NotFound from '@/app/[locale]/[store]/(hub)/not-found'
import { toApiListing } from '@/lib/api/views'
import { getQueryClient } from '@/modules/hub/query-client'
import { expectNotFound } from '../helpers/catalog'
import { stubMatchMediaAtWidth } from '../helpers/match-media'
import { render, renderPage } from '../helpers/render'

/** What a reader sees at an address nobody has: the site they are on, two ways on, and what is close to it. */
const server = setupServer(
  http.get('*/api/v1/search', () => HttpResponse.json({ results: [toApiListing(DELTA)], total: 1, nextOffset: null }))
)

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => {
  server.resetHandlers()
  getQueryClient().clear()
})
afterAll(() => server.close())

describe('an address nobody has', () => {
  it('says so under the mark, and offers Today, Search and what is closest', async () => {
    await renderPage(<NotFound />, { pathname: '/apps/delta' })
    const main = screen.getByRole('main')

    expect(screen.getByRole('heading', { level: 1, name: 'This page isn’t on the shelf' })).toBeInTheDocument()
    expect(screen.getByText('It may have moved, or the source that listed it took it down.')).toBeInTheDocument()
    expect(main.querySelector('[data-slot="logo-mark"]')).not.toBeNull()
    expect(screen.getByRole('link', { name: 'Go to Today' })).toHaveAttribute('href', '/')
    expect(main.querySelector('[data-slot="not-found-search"]')).toHaveTextContent('Search')
    expect(await screen.findByRole('region', { name: 'Closest matches' })).toBeInTheDocument()
  })

  it('stands in the site’s own chrome, with nothing lit in it', async () => {
    const view = await renderPage(<NotFound />, { pathname: '/nowhere' })

    expect(view.container.querySelector('[data-slot="hub-chrome"]')).not.toBeNull()
    expect(view.container.querySelector('[aria-current="page"]')).toBeNull()
  })

  it('is every address no page has, and none a search engine keeps', async () => {
    await expectNotFound(() =>
      Unknown({
        params: Promise.resolve({ locale: 'en-GB', store: 'all', rest: ['nowhere', 'at', 'all'] }),
        searchParams: Promise.resolve({})
      })
    )
    expect(metadata.robots).toEqual({ index: false })
  })

  it('has no axe violations', async () => {
    const view = render(<NotFound />, { pathname: '/apps/delta' })
    await screen.findByRole('region', { name: 'Closest matches' })

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
