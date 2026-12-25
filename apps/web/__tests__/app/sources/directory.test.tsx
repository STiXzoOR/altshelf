import { NextIntlClientProvider } from 'next-intl'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { OnUrlUpdateFunction } from 'nuqs/adapters/testing'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { FRINGE, STIX } from '@altshelf/constants/test-support/catalog'
import Directory from '@/app/[locale]/[store]/(hub)/sources/page'
import type { HubRepository } from '@/data/hub-types'
import german from '@/messages/de.json'
import { DirectoryFilter } from '@/modules/hub/directory-filter'
import { currentHub, EMPTY, resetHub, stubHub } from '../../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render, renderPage } from '../../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const at = (query: Record<string, string> = {}, store = 'all') => ({
  params: Promise.resolve({ locale: 'en-GB', store }),
  searchParams: Promise.resolve(query)
})

/** The page at an address, with the same address for what reads it in the browser. */
async function show(query: Record<string, string> = {}, store = 'all') {
  return await renderPage(await Directory(at(query, store)), {
    searchParams: new URLSearchParams(query).toString(),
    pathname: '/sources'
  })
}

const OFFICIAL = { ...STIX, slug: 'altstore', name: 'AltStore', trust: 'official', appCount: 6 } as const

const answers = (sources: Awaited<ReturnType<HubRepository['directory']>>['sources'], total = sources.length) =>
  vi.fn<HubRepository['directory']>(() => Promise.resolve({ sources, total }))

const headings = () => screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)

beforeEach(() => stubMatchMediaAtWidth(1280))
afterEach(() => resetHub())

describe('the sources directory', () => {
  it('opens with how many sources there are, and what to do with one', async () => {
    await show()

    expect(screen.getByRole('heading', { level: 1, name: 'Sources' })).toBeInTheDocument()
    expect(screen.getByText(/^2 public sources, read every day\. Browse one here/)).toBeInTheDocument()
  })

  it('lists each source with who runs it, how much it carries, and an Add of its own beside the link', async () => {
    await show()
    const row = screen.getByRole('link', { name: 'STiX Apps' }).closest<HTMLElement>('[data-slot="source-row"]')!

    expect(within(row).getByRole('link')).toHaveAttribute('href', '/sources/stix')
    expect(row).toHaveTextContent('Developer · 42 apps')
    const add = within(row).getByRole('button', { name: 'Add STiX Apps' })
    expect(add).toHaveAttribute('data-slot', 'get-button')
    expect(add.closest('a')).toBeNull()
  })

  it('says what is wrong with a source, and nothing about one with nothing wrong', async () => {
    stubHub({ directory: answers([STIX, FRINGE, { ...STIX, slug: 'quiet', name: 'Quiet Repo', health: 'degraded' }]) })
    await show()
    const rowOf = (name: string) => screen.getByRole('link', { name }).closest<HTMLElement>('[data-slot="source-row"]')!

    expect(rowOf('STiX Apps').querySelector('[data-slot="health-dot"]')).toBeNull()
    expect(rowOf('STiX Apps').querySelector('[data-slot="lockup-labels"]')).toBeNull()
    expect(rowOf('Quiet Repo')).toHaveTextContent('Couldn’t be read')
    expect(rowOf('Fringe Repo')).toHaveTextContent('Couldn’t be read')
    expect(within(rowOf('Fringe Repo')).getByText('Mature')).toBeInTheDocument()
    expect(within(rowOf('Fringe Repo')).getByText('Tweaked build')).toBeInTheDocument()
  })

  it('puts the official ones first, in a group of their own', async () => {
    const directory = answers([OFFICIAL, STIX])
    stubHub({ directory })
    await show()

    expect(directory).toHaveBeenCalledWith({ page: 1, isTiered: true }, 'all')
    expect(headings()).toEqual(['Official', 'More sources'])
    expect(within(screen.getByRole('list', { name: 'Official' })).getAllByRole('link')).toHaveLength(1)
    expect(document.querySelectorAll('[data-slot="official-mark"]')).toHaveLength(1)
  })

  it('has no groups under a filter or a search', async () => {
    const directory = answers([OFFICIAL, STIX])
    stubHub({ directory })
    const first = await show({ trust: 'official' })
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0)
    expect(directory).toHaveBeenLastCalledWith({ trust: 'official', page: 1 }, 'all')
    first.unmount()

    await show({ q: 'store' })
    expect(screen.queryAllByRole('heading', { level: 2 })).toHaveLength(0)
    expect(directory).toHaveBeenLastCalledWith({ query: 'store', page: 1 }, 'all')
  })

  it('says how many a filter or a search found, to a reader who cannot see them come', async () => {
    stubHub({ directory: answers([STIX], 1) })
    const view = await show({ q: 'stix' })
    const count = view.container.querySelector('[data-slot="directory-count"]')

    expect(count).toHaveAttribute('role', 'status')
    expect(count).toHaveTextContent('1 source')
  })

  it('reads the directory for the reader’s store, from the path (ADR 0048)', async () => {
    const directory = answers([STIX])
    stubHub({ directory })
    await show({}, 'classic')

    expect(directory).toHaveBeenCalledWith(expect.objectContaining({ page: 1 }), 'classic')
  })

  it('has a list on a phone and cards elsewhere, with the publisher’s line on a card alone', async () => {
    stubHub({ directory: answers([{ ...STIX, subtitle: 'Apps by STiX' }]) })
    const view = await show()

    expect(view.container.querySelector('[data-slot="source-row"]')).toHaveClass(
      'rounded-3xl',
      'bg-card',
      'phone:bg-transparent',
      'phone:rounded-none'
    )
    expect(screen.getByText('Apps by STiX')).toHaveClass('phone:hidden')
  })

  it('says that AltShelf lists what other people publish', async () => {
    await show()

    expect(screen.getAllByText(/lists what third-party sources publish/).length).toBeGreaterThan(0)
  })

  it('has no axe violations', async () => {
    stubHub({ directory: answers([OFFICIAL, STIX, FRINGE]) })
    const view = await show()

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('finding a source', () => {
  it('offers the five trust levels as a segmented control, with All first', async () => {
    await show()
    const filter = screen.getByRole('group', { name: 'Trust' })

    expect(filter).toHaveAttribute('data-slot', 'segmented')
    expect(
      within(filter)
        .getAllByRole('button')
        .map((option) => option.textContent)
    ).toEqual(['All', 'Official', 'Developer', 'Community', 'Unverified'])
    expect(within(filter).getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('reads the filter and the words from the address', async () => {
    await show({ trust: 'developer', q: 'stix' })

    expect(screen.getByRole('button', { name: 'Developer' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('searchbox', { name: 'Search sources' })).toHaveValue('stix')
  })

  it('writes the words to the address as they are typed, from the first page, and keeps the filter', async () => {
    const onUrlUpdate = vi.fn<OnUrlUpdateFunction>()
    await renderPage(await Directory(at({ trust: 'developer', page: '2' })), {
      searchParams: 'trust=developer&page=2',
      pathname: '/sources',
      onUrlUpdate
    })
    await userEvent.type(screen.getByRole('searchbox', { name: 'Search sources' }), 'stix')

    await waitFor(() => expect(onUrlUpdate.mock.lastCall?.[0].queryString).toBe('?trust=developer&q=stix'))
  })

  it('works before the page is ready, as a form that asks for the same address', async () => {
    await show({ trust: 'developer' })
    const form = screen.getByRole('search', { name: 'Search sources' })

    expect(form).toHaveAttribute('action', '/sources')
    expect(form.querySelector('input[type="hidden"][name="trust"]')).toHaveValue('developer')
  })

  it('says how many there are to search, for the reader’s store', async () => {
    const directory = answers([STIX])
    const directoryTotal = vi.fn<HubRepository['directoryTotal']>(() => Promise.resolve(57))
    stubHub({ directory, directoryTotal })
    await show({ q: 'stix' }, 'pal')

    expect(screen.getByPlaceholderText('Search 57 sources')).toBeInTheDocument()
    // The same number over it, with the store it is for.
    expect(screen.getByText(/^57 public sources with apps for AltStore PAL, read every day\./)).toBeInTheDocument()
    expect(directoryTotal).toHaveBeenCalledExactlyOnceWith('pal')
    // A count is no reason to read a page of sources.
    expect(directory).toHaveBeenCalledTimes(1)
  })

  it('adds no step to the history for a search already in the address, and lets the keyboard go', async () => {
    const onUrlUpdate = vi.fn<OnUrlUpdateFunction>()
    await renderPage(await Directory(at({ q: 'stix' })), { searchParams: 'q=stix', pathname: '/sources', onUrlUpdate })
    const field = screen.getByRole('searchbox', { name: 'Search sources' })
    await userEvent.type(field, '{Enter}')

    await waitFor(() => expect(onUrlUpdate).toHaveBeenCalled())
    expect(onUrlUpdate.mock.lastCall?.[0].options.history).toBe('replace')
    expect(field).not.toHaveFocus()
  })

  it('stays in the reader’s language before the page is ready', () => {
    render(
      <NextIntlClientProvider locale='de' messages={german}>
        <DirectoryFilter count={2} />
      </NextIntlClientProvider>
    )

    expect(screen.getByRole('search')).toHaveAttribute('action', '/de/sources')
  })

  it('offers to submit a source that nobody has by that name', async () => {
    stubHub({ directory: answers([]) })
    await show({ q: 'nothing like it' })

    expect(screen.getByText('No source by that name')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Submit a source' })).toHaveAttribute('href', '/sources?submit=true')
  })

  it('leads back to every source from a filter with none, and from a page past the end', async () => {
    stubHub({ directory: answers([]) })
    const first = await show({ trust: 'official' })
    expect(screen.getByRole('link', { name: 'See every source' })).toHaveAttribute('href', '/sources')
    first.unmount()

    stubHub({ directory: answers([], 30) })
    await show({ page: '9' })
    expect(screen.getByRole('link', { name: 'See every source' })).toHaveAttribute('href', '/sources')
    // "Page 9 of 2" over nothing, with a way back to a page as empty.
    expect(screen.queryByRole('navigation', { name: 'Pages' })).toBeNull()
  })

  it('says that nothing is indexed when nothing is', async () => {
    stubHub(EMPTY)
    await show()

    expect(screen.getByText('No sources yet')).toBeInTheDocument()
  })
})

describe('the end of the directory', () => {
  it('leads to submitting a source, and to the health of them all with the real counts', async () => {
    const report = await currentHub().health()
    const health = vi.fn<HubRepository['health']>(() => Promise.resolve(report))
    stubHub({ health })
    await show()
    const submit = screen.getByRole('link', { name: /Know a source we don’t list\?/ })
    const link = screen.getByRole('link', { name: /Source health/ })

    expect(submit).toHaveAttribute('href', '/sources?submit=true')
    expect(link).toHaveAttribute('href', '/status')
    expect(health).toHaveBeenCalledTimes(1)
    expect(link).toHaveTextContent('1 could be read, 1 couldn’t be read')
    // The card every other page ends with, whose arrow turns with the direction of the words.
    expect(link).toHaveClass('rounded-4xl')
    expect(link.querySelector(':scope > svg')).toHaveClass('rtl:rotate-180')
    expect(
      screen.getByRole('link', { name: 'STiX Apps' }).compareDocumentPosition(submit) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  it('opens the submit dialog on the page when the address says submit=true', async () => {
    await show({ submit: 'true' })

    const dialog = await screen.findByRole('dialog', { name: 'Submit a source' })
    expect(within(dialog).getByLabelText('Source URL')).toBeInTheDocument()
    // The directory is still behind it — hidden from assistive technology while the dialog is modal, as it should be.
    expect(screen.getByRole('heading', { level: 1, name: 'Sources', hidden: true })).toBeInTheDocument()
  })

  it('mounts the submit dialog closed', async () => {
    await show()

    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('pages the directory, keeping the filter and the words in every step', async () => {
    stubHub({ directory: answers([STIX, FRINGE], 60) })
    await show({ trust: 'developer', q: 'a b', page: '2' })
    const pages = screen.getByRole('navigation', { name: 'Pages' })

    expect(within(pages).getByText('Page 2 of 3')).toBeInTheDocument()
    expect(within(pages).getByRole('link', { name: 'Next' })).toHaveAttribute(
      'href',
      '/sources?trust=developer&q=a+b&page=3'
    )
    expect(within(pages).getByRole('link', { name: 'Previous' })).toHaveAttribute(
      'href',
      '/sources?trust=developer&q=a+b'
    )
  })

  it('shows no pagination for a directory that fits on one page', async () => {
    await show()

    expect(screen.queryByRole('navigation', { name: 'Pages' })).not.toBeInTheDocument()
  })
})
