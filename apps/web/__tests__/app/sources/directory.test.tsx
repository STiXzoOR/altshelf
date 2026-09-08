import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { STIX } from '@altshelf/constants/test-support/catalog'
import Directory from '@/app/[locale]/(hub)/sources/page'
import type { HubRepository } from '@/data/hub-types'
import { givenStore } from '../../helpers/cookies.ts'
import { EMPTY, resetHub, stubHub } from '../../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { renderPage } from '../../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const params = { params: Promise.resolve({ locale: 'en-GB' }), searchParams: Promise.resolve({}) }

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetHub()
})

describe('the sources directory', () => {
  it('lists a card per source, linking to its storefront', async () => {
    await renderPage(await Directory(params))

    // Awaited: the cards stream in under `Suspense` so the page can be a static shell.
    expect(await screen.findByRole('link', { name: /STiX Apps/ })).toHaveAttribute('href', '/sources/stix')
  })

  it('says what a reviewer decided, and what the last run found only when it found something wrong', async () => {
    await renderPage(await Directory(params))
    const card = await screen.findByRole('link', { name: /STiX Apps/ })

    expect(within(card).getByText('Developer')).toBeInTheDocument()
    // A healthy feed is marked with nothing, as the App Store marks nothing that is fine.
    expect(within(card).queryByText('Online')).toBeNull()
    expect(card.querySelector('[data-slot="health-dot"]')).toBeNull()
  })

  it('words the app count rather than printing a bare number', async () => {
    await renderPage(await Directory(params))

    expect(within(await screen.findByRole('link', { name: /STiX Apps/ })).getByText('42 apps')).toBeInTheDocument()
  })

  it('says that AltShelf lists what other people publish', async () => {
    await renderPage(await Directory(params))

    await screen.findByRole('link', { name: /STiX Apps/ })

    expect(screen.getAllByText(/lists what third-party sources publish/).length).toBeGreaterThan(0)
  })

  it('shows the empty state when nothing is indexed', async () => {
    stubHub(EMPTY)
    await renderPage(await Directory(params))

    expect(await screen.findByText('No sources yet')).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = await renderPage(await Directory(params))
    await screen.findByRole('link', { name: /STiX Apps/ })
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

const TWO_PAGES = {
  sources: [
    { ...STIX, slug: 'stix', name: 'STiX Apps' },
    { ...STIX, slug: 'fringe', name: 'Fringe' }
  ],
  total: 30
}

describe('the sources directory as Top Charts', () => {
  it('opens with the title and the way to submit a source, and no lede, as Top Charts does', async () => {
    await renderPage(await Directory(params))

    expect(screen.getByRole('heading', { level: 1, name: 'Sources' })).toBeInTheDocument()
    expect(screen.queryByText(/what a reviewer decided/)).toBeNull()
    expect(screen.getByRole('link', { name: 'Submit a source' })).toHaveAttribute('href', '/sources?submit=true')
  })

  it('mounts the submit dialog, closed until the address opens it (2026-09-07)', async () => {
    await renderPage(await Directory(params))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('opens the submit dialog on the page when the address says submit=true', async () => {
    await renderPage(await Directory({ ...params, searchParams: Promise.resolve({ submit: 'true' }) }), {
      searchParams: 'submit=true',
      pathname: '/sources'
    })

    const dialog = await screen.findByRole('dialog', { name: 'Submit a source' })
    expect(within(dialog).getByLabelText('Source URL')).toBeInTheDocument()
    // The directory is still behind it — hidden from assistive technology while the dialog is modal, as it should be.
    expect(screen.getByRole('heading', { level: 1, name: 'Sources', hidden: true })).toBeInTheDocument()
  })

  it('offers a second way to submit a source at the foot of the directory, where a reader who found nothing lands', async () => {
    await renderPage(await Directory(params))
    const results = await screen.findByRole('group', { name: 'Trust' })
    const links = screen.getAllByRole('link', { name: /Submit a source/ })

    expect(links).toHaveLength(2)
    expect(links[1]).toHaveAttribute('href', '/sources?submit=true')
    expect(links[1]?.closest('[data-slot="submit-source"]')).not.toBeNull()
    expect(results.compareDocumentPosition(links[1]!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('centres the trust filter over the grid and keeps the count at the end, as Top Charts lays its controls out', async () => {
    const view = await renderPage(await Directory(params))
    await screen.findByRole('group', { name: 'Trust' })

    const toolbar = view.container.querySelector('[data-slot="directory-toolbar"]')
    expect(toolbar).toHaveClass('sm:grid-cols-[1fr_auto_1fr]')
    expect(view.container.querySelector('[data-slot="directory-filter"]')).toHaveClass('sm:col-start-2')
    expect(view.container.querySelector('[data-slot="directory-count"]')).toHaveClass('sm:justify-self-end')
  })

  it('offers a trust filter with All first', async () => {
    await renderPage(await Directory(params))
    const filter = await screen.findByRole('group', { name: 'Trust' })

    expect(
      within(filter)
        .getAllByRole('button')
        .map((option) => option.textContent)
    ).toEqual(['All', 'Official', 'Developer', 'Community', 'Unverified'])
    expect(within(filter).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('reads the directory for the reader’s store, from the cookie (ADR 0043)', async () => {
    givenStore('classic')
    const directory = vi.fn<HubRepository['directory']>(() => Promise.resolve(TWO_PAGES))
    stubHub({ directory })
    await renderPage(await Directory(params))
    await screen.findByRole('group', { name: 'Trust' })

    expect(directory).toHaveBeenCalledWith(expect.objectContaining({ page: 1 }), 'classic')
  })

  it('reads the trust filter from the address', async () => {
    const directory = vi.fn<HubRepository['directory']>(() => Promise.resolve(TWO_PAGES))
    stubHub({ directory })
    await renderPage(await Directory({ ...params, searchParams: Promise.resolve({ trust: 'developer' }) }), {
      searchParams: '?trust=developer'
    })
    const filter = await screen.findByRole('group', { name: 'Trust' })

    expect(within(filter).getByRole('button', { name: 'Developer' })).toHaveAttribute('aria-pressed', 'true')
    expect(directory).toHaveBeenCalledWith(expect.objectContaining({ trust: 'developer', page: 1 }), 'all')
  })

  it('lays the cards out as Top Charts does: two across at 20 below lg, five across at 24 from xl', async () => {
    // The charts dump: 160px columns at 20 on the phone, 252 at 20 on the tablet, five 200.8 columns at 24 at 1440.
    const view = await renderPage(await Directory(params))
    await screen.findByRole('link', { name: /STiX Apps/ })
    const grid = view.container.querySelector('[data-slot="directory-grid"]')

    expect(grid).toHaveClass('mt-5.25', 'grid-cols-2', 'gap-5', 'lg:grid-cols-4', 'lg:gap-6', 'xl:grid-cols-5')
    expect(grid).not.toHaveClass('gap-3', 'sm:grid-cols-3', 'sm:gap-4', 'lg:gap-6.25')
  })

  it('counts the sources and ranks the cards in the directory order', async () => {
    stubHub({ directory: () => Promise.resolve(TWO_PAGES) })
    const view = await renderPage(await Directory(params))
    await screen.findByRole('link', { name: /Fringe/ })

    expect(screen.getByText('30 sources')).toBeInTheDocument()
    const cards = [...view.container.querySelectorAll('[data-slot="source-card"]')]
    expect(cards.map((card) => card.querySelector('[data-slot="chart-card-rank"]')?.textContent)).toEqual(['1', '2'])
    expect(cards.map((card) => card.querySelector('[data-slot="chart-card-name"]')?.textContent)).toEqual([
      'STiX Apps',
      'Fringe'
    ])
  })

  it('pages the directory, keeping the trust filter in every step', async () => {
    stubHub({ directory: () => Promise.resolve(TWO_PAGES) })
    await renderPage(await Directory({ ...params, searchParams: Promise.resolve({ trust: 'developer' }) }), {
      searchParams: '?trust=developer'
    })
    const pages = await screen.findByRole('navigation', { name: 'Pages' })

    expect(within(pages).getByText('Page 1 of 2')).toBeInTheDocument()
    expect(within(pages).getByRole('link', { name: 'Next' })).toHaveAttribute('href', '/sources?trust=developer&page=2')
    expect(within(pages).queryByRole('link', { name: 'Previous' })).not.toBeInTheDocument()
  })

  it('reads the second page from the address', async () => {
    const directory = vi.fn<HubRepository['directory']>(() => Promise.resolve(TWO_PAGES))
    stubHub({ directory })
    await renderPage(await Directory({ ...params, searchParams: Promise.resolve({ page: '2' }) }), {
      searchParams: '?page=2'
    })
    const pages = await screen.findByRole('navigation', { name: 'Pages' })

    expect(directory).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }), 'all')
    expect(within(pages).getByRole('link', { name: 'Previous' })).toHaveAttribute('href', '/sources')
    // The second page's ranks continue from the first.
    expect(screen.getAllByText(/^2[56]$/).length).toBeGreaterThan(0)
  })

  it('shows no pagination for a directory that fits on one page', async () => {
    await renderPage(await Directory(params))
    await screen.findByRole('link', { name: /STiX Apps/ })

    expect(screen.queryByRole('navigation', { name: 'Pages' })).not.toBeInTheDocument()
  })
})
