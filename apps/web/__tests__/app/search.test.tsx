import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import SearchPage, { generateMetadata } from '@/app/[locale]/[store]/(hub)/search/page'
import type { SearchQuery } from '@/data/hub-types'
import { resetHub, stubHub } from '../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../helpers/match-media'
import { renderPage } from '../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const page = (store = 'all') => ({
  params: Promise.resolve({ locale: 'en-GB', store }),
  searchParams: Promise.resolve({})
})

/** A catalogue that holds only these words. */
const holding = (...words: string[]) => {
  const asked: SearchQuery[] = []
  stubHub({
    search: (query) => {
      asked.push(query)
      return Promise.resolve(
        words.includes(query.q)
          ? { listings: [DELTA], total: 1, nextOffset: null }
          : { listings: [DELTA], total: 1, nextOffset: null, isLoose: true }
      )
    }
  })
  return asked
}

beforeEach(() => {
  stubMatchMediaAtWidth(390)
})

afterEach(() => {
  resetHub()
  localStorage.clear()
})

/** The Search tab (redesign §7.3): what a reader has before they have typed anything. */
describe('/search', () => {
  it('has its large title, and lights Search and no tab', async () => {
    await renderPage(await SearchPage(page()), { device: 'phone' })

    expect(screen.getByRole('heading', { level: 1, name: 'Search' })).toHaveClass('text-large-title')
    const tabs = within(screen.getByRole('navigation', { name: 'Tabs' }))
    expect(tabs.getByRole('link', { name: 'Search' })).toHaveAttribute('aria-current', 'page')
    expect(tabs.getByRole('link', { name: 'Search' })).toHaveAttribute('href', '/search')
    expect(tabs.getByRole('link', { name: 'Apps' })).not.toHaveAttribute('aria-current')
  })

  it('has a field of glass that sends the words to the results, on a phone and an iPad', async () => {
    const view = await renderPage(await SearchPage(page()), { device: 'phone' })
    const main = within(screen.getByRole('main'))
    const form = main.getByRole('search', { name: 'Search apps and sources' })

    expect(form).toHaveAttribute('action', '/apps')
    expect(form).toHaveAttribute('method', 'get')
    expect(form).toHaveClass('desktop:hidden')
    const field = main.getByRole('searchbox', { name: 'Search apps and sources' })
    expect(field).toHaveAttribute('name', 'q')
    expect(field.closest('[data-slot="input-group"]')).toHaveClass('material-glass')
    expect(view.container.querySelector('#main [data-slot="page-title"] input')).toBeNull()
  })

  it('remembers what was sent, and shows it as the first recent search', async () => {
    await renderPage(await SearchPage(page()), { device: 'phone' })
    const form = within(screen.getByRole('main')).getByRole('search')
    form.addEventListener('submit', (event) => event.preventDefault())
    fireEvent.change(within(form).getByRole('searchbox'), { target: { value: 'delta' } })
    fireEvent.submit(form)

    expect(within(await screen.findByRole('region', { name: 'Recent' })).getByRole('link')).toHaveTextContent('delta')
  })

  it('offers at most four words, each of which finds something in the reader’s store', async () => {
    const asked = holding('manga', 'shortcuts', 'music', 'video', 'notes')
    await renderPage(await SearchPage(page('pal')), { device: 'phone' })
    const links = within(screen.getByRole('region', { name: 'Discover' })).getAllByRole('link')

    expect(links.map((link) => link.textContent)).toEqual(['manga', 'shortcuts', 'music', 'video'])
    expect(links[0]).toHaveAttribute('href', '/apps?q=manga')
    // They are searches and not prose, so a German page says they are English.
    expect(links.every((link) => link.querySelector('[lang="en"]') !== null)).toBe(true)
    expect(new Set(asked.map((query) => query.store))).toEqual(new Set(['pal']))
  })

  it('has no Discover where none of the words finds anything', async () => {
    holding()
    await renderPage(await SearchPage(page()), { device: 'phone' })

    expect(screen.queryByRole('region', { name: 'Discover' })).toBeNull()
  })

  it('tiles the categories with enough apps, Games among them and first', async () => {
    await renderPage(await SearchPage(page()), { device: 'phone' })
    const tiles = within(screen.getByRole('region', { name: 'Browse by category' })).getAllByRole('link')

    expect(
      tiles.map((tile) => [
        tile.querySelector('[data-slot="category-tile-label"]')?.textContent,
        tile.getAttribute('href')
      ])
    ).toEqual([
      ['Games', '/games'],
      ['Utilities', '/categories/utilities']
    ])
  })

  it('leads to every source, with how many the reader’s store has', async () => {
    stubHub({ directory: (_query, store) => Promise.resolve({ sources: [], total: store === 'pal' ? 57 : 285 }) })
    await renderPage(await SearchPage(page('pal')), { device: 'phone' })
    const link = screen.getByRole('link', { name: /Browse every source/ })

    expect(link).toHaveAttribute('href', '/sources')
    expect(link).toHaveTextContent('57 sources')
  })

  it('has no axe violations', async () => {
    const view = await renderPage(await SearchPage(page()), { device: 'phone' })

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })

  it('describes itself for a link preview', async () => {
    const metadata = await generateMetadata(page())

    expect(metadata.title).toBe('Search')
    expect(metadata.alternates?.canonical).toBe('/search')
    expect(metadata.openGraph?.images).toMatchObject([{ url: '/search/opengraph-image' }])
  })
})
