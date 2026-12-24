import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import type { Listing } from '@altshelf/constants/catalog'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import AppsPage, { generateMetadata } from '@/app/[locale]/[store]/(hub)/sources/[slug]/apps/page'
import { expectNotFound, NOTHING, resetCatalog, SLUG, stubCatalog } from '../../helpers/catalog'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog')
  return { repository: helpers.currentRepository }
})

const LOCALE = 'en-GB'

const params = (slug = SLUG, store = 'all') => ({
  params: Promise.resolve({ locale: LOCALE, store, slug }),
  searchParams: Promise.resolve({})
})

/** What the page's status regions say. The chrome has one of its own, for a lost network. */
const statuses = () => screen.getAllByRole('status').map((region) => region.textContent)

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetCatalog()
})

describe("a source's apps", () => {
  it('titles the page for what it lists', async () => {
    render(await AppsPage(params()))
    expect(screen.getByRole('heading', { level: 1, name: 'Apps' })).toBeInTheDocument()
  })

  it('says whose apps they are, and leads back to the source', async () => {
    const view = render(await AppsPage(params()), { device: 'phone' })
    const title = view.container.querySelector<HTMLElement>('[data-slot="page-title"]')!

    expect(title.querySelector('[data-slot="page-title-eyebrow"]')).toHaveTextContent('STiX Apps')
    expect(within(title).getByRole('link', { name: 'Back' })).toHaveAttribute('href', `/sources/${SLUG}`)
  })

  it('keeps 28px between the columns of lockups, and no gap between rows the hairlines already part', async () => {
    const view = render(await AppsPage(params()))

    expect(view.container.querySelector('[data-slot="lockup-list"]')).toHaveClass('sm:gap-x-7')
    expect(view.container.querySelector('[data-slot="lockup-list"]')).not.toHaveClass('gap-2', 'lg:gap-y-6')
  })

  it('lists every app the source carries', async () => {
    render(await AppsPage(params()))

    // Named rather than counted across the page: the tab bar and the sidebar are lists too.
    const list = within(screen.getByRole('list', { name: 'Apps' }))
    expect(list.getAllByRole('listitem')).toHaveLength(3)
  })

  it('links each row to the app rather than to the download', async () => {
    render(await AppsPage(params()))
    expect(screen.getByRole('link', { name: /Delta/ })).toHaveAttribute(
      'href',
      `/sources/${SLUG}/apps/com.rileytestut.Delta`
    )
  })

  it('answers 404 for a slug nobody has', async () => {
    stubCatalog(NOTHING)
    await expectNotFound(() => AppsPage(params('nobody')))
  })

  it('says what it lists and whose it is', async () => {
    const metadata = await generateMetadata(params())
    expect(metadata.title).toBe('Apps from STiX Apps')
    expect(metadata.alternates?.canonical).toBe(`/sources/${SLUG}/apps`)
  })
})

/** Milestone 4b (§19.7): the list searches in place, through the address, without a request. */
describe("a source's apps, searched in place", () => {
  const withQuery = (q: string) => ({
    params: Promise.resolve({ locale: LOCALE, store: 'all', slug: SLUG }),
    searchParams: Promise.resolve({ q })
  })

  it("puts no search field in the title: the sidebar's field is the search here too, live on this route", async () => {
    render(await AppsPage(params()))
    const title = screen.getByRole('heading', { level: 1, name: 'Apps' }).closest('[data-slot="page-title"]')

    expect(within(title as HTMLElement).queryByRole('searchbox')).toBeNull()
  })

  it('narrows the rows to the query in the address, and says how many are left', async () => {
    render(await AppsPage(params()), { searchParams: 'q=delta' })

    const list = within(screen.getByRole('list', { name: 'Apps' }))
    await waitFor(() => expect(list.getAllByRole('listitem')).toHaveLength(1))
    expect(list.getByRole('link', { name: /Delta/ })).toBeInTheDocument()
    expect(statuses()).toContain('1 app')
  })

  it('matches the developer and the subtitle, not only the name', async () => {
    render(await AppsPage(params()), { searchParams: 'q=testut' })

    const list = within(screen.getByRole('list', { name: 'Apps' }))
    await waitFor(() => expect(list.queryByRole('link', { name: /Dolphin/ })).not.toBeInTheDocument())
    expect(list.getByRole('link', { name: /Delta/ })).toBeInTheDocument()
  })

  it('says that nothing matched, rather than showing an empty page', async () => {
    render(await AppsPage(params()), { searchParams: 'q=zzz' })

    expect(await screen.findByText('Nothing matched')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Apps' })).not.toBeInTheDocument()
  })

  it('reads the query from the address, so a copied link filters the same way', async () => {
    render(await AppsPage(withQuery('clip')), { searchParams: '?q=clip' })
    const list = within(screen.getByRole('list', { name: 'Apps' }))

    expect(list.getAllByRole('listitem')).toHaveLength(1)
    expect(list.getByRole('link', { name: /Clip/ })).toBeInTheDocument()
  })

  it('keeps the empty source’s own words when there is nothing to search', async () => {
    stubCatalog({ listings: () => Promise.resolve([]) })
    render(await AppsPage(params()))

    expect(screen.getByText('No apps yet')).toBeInTheDocument()
  })

  it('shows apps of no known kind under a store too, and says that nobody knows', async () => {
    const unknown = { ...DELTA, kinds: [] }
    stubCatalog({
      listings: (_slug: string, store: string) =>
        Promise.resolve(
          store === 'all' ? [unknown, { ...unknown, app: { ...DELTA.app, bundleId: 'com.two', name: 'Two' } }] : []
        )
    })
    render(await AppsPage(params(SLUG, 'sidestore')))

    expect(screen.getByText('AltShelf can’t tell which store installs these apps')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Delta/ })).toBeInTheDocument()
  })

  it('says under the list how many it left out because nobody knows which store installs them', async () => {
    const ipa = { ...DELTA, kinds: ['ipa'] as const }
    const unknown = { ...DELTA, kinds: [], app: { ...DELTA.app, bundleId: 'com.one', name: 'One' } }
    stubCatalog({
      listings: (_slug: string, store: string) => Promise.resolve(store === 'all' ? [ipa, unknown] : [ipa])
    })
    render(await AppsPage(params(SLUG, 'sidestore')))

    expect(screen.getByText('AltShelf can’t tell which store installs 1 more')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show every store' })).toBeInTheDocument()
  })

  it('says nothing of them under a search, whose count is not the source’s', async () => {
    const ipa = { ...DELTA, kinds: ['ipa'] as const }
    const unknown = { ...DELTA, kinds: [], app: { ...DELTA.app, bundleId: 'com.one', name: 'One' } }
    stubCatalog({
      listings: (_slug: string, store: string) => Promise.resolve(store === 'all' ? [ipa, unknown] : [ipa])
    })
    render(await AppsPage(params(SLUG, 'sidestore')), { searchParams: 'q=delta' })

    expect(screen.getByRole('link', { name: /Delta/ })).toBeInTheDocument()
    expect(screen.queryByText(/can’t tell which store installs/)).toBeNull()
  })

  it('says that nothing is for the reader’s store, and not that nothing was published', async () => {
    const ipa = { ...DELTA, kinds: ['ipa'] as const }
    stubCatalog({ listings: (_slug: string, store: string) => Promise.resolve(store === 'all' ? [ipa] : []) })
    render(await AppsPage(params(SLUG, 'pal')))

    expect(screen.getByText('Nothing here for AltStore PAL')).toBeInTheDocument()
    expect(screen.queryByText('No apps yet')).toBeNull()
  })

  it('has no axe violations', async () => {
    const view = render(await AppsPage(params()))
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

/**
 * A source can carry over a thousand apps, and a page that rendered every one ran to 135,000 pixels on a phone. The
 * App Store never lists more than a screen or two without paging; the rows come sixty at a time, the search still
 * reads every one, and the page is in the address as the directory's is.
 */
describe('a source with more apps than a page', () => {
  const LONG: readonly Listing[] = Array.from({ length: 130 }, (_, index) => ({
    ...DELTA,
    app: { ...DELTA.app, bundleId: `app.number.${index + 1}`, name: `Entry ${String(index + 1).padStart(3, '0')}` }
  }))

  beforeEach(() => {
    stubCatalog({ listings: () => Promise.resolve(LONG) })
  })

  it('shows sixty rows at a time and offers the next page', async () => {
    render(await AppsPage(params()))
    const list = within(screen.getByRole('list', { name: 'Apps' }))

    expect(list.getAllByRole('listitem')).toHaveLength(60)
    expect(list.getByRole('link', { name: /Entry 001/ })).toBeInTheDocument()
    expect(list.queryByRole('link', { name: /Entry 061/ })).toBeNull()
    const pages = within(screen.getByRole('navigation', { name: 'Pages' }))
    expect(pages.getByText('Page 1 of 3')).toBeInTheDocument()
    expect(pages.getByRole('link', { name: 'Next' })).toHaveAttribute('href', `/sources/${SLUG}/apps?page=2`)
  })

  it('reads the page from the address, so a copied link opens the same rows', async () => {
    render(await AppsPage(params()), { searchParams: 'page=3' })
    const list = within(screen.getByRole('list', { name: 'Apps' }))

    expect(list.getAllByRole('listitem')).toHaveLength(10)
    expect(list.getByRole('link', { name: /Entry 130/ })).toBeInTheDocument()
    expect(within(screen.getByRole('navigation', { name: 'Pages' })).getByText('Page 3 of 3')).toBeInTheDocument()
  })

  it('searches every page, counts every match, and keeps the query on the page links', async () => {
    render(await AppsPage(params()), { searchParams: 'q=entry 0' })
    const list = within(screen.getByRole('list', { name: 'Apps' }))

    // "entry 0" matches 001 to 099: two pages of them, and the count is all of them.
    expect(statuses()).toContain('99 apps')
    expect(list.getAllByRole('listitem')).toHaveLength(60)
    expect(
      within(screen.getByRole('navigation', { name: 'Pages' })).getByRole('link', { name: 'Next' })
    ).toHaveAttribute('href', `/sources/${SLUG}/apps?q=entry+0&page=2`)
  })
})
