import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import AppsPage, { generateMetadata } from '@/app/[locale]/(hub)/sources/[slug]/apps/page'
import { expectNotFound, NOTHING, resetCatalog, SLUG, stubCatalog } from '../../helpers/catalog'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog')
  return { repository: helpers.currentRepository }
})

const LOCALE = 'en-GB'

const params = (slug = SLUG) => ({
  params: Promise.resolve({ locale: LOCALE, slug }),
  searchParams: Promise.resolve({})
})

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
    expect(metadata.title).toBe('Apps')
    expect(metadata.alternates?.canonical).toBe(`/sources/${SLUG}/apps`)
  })
})

/** Milestone 4b (§19.7): the list searches in place, through the address, without a request. */
describe("a source's apps, searched in place", () => {
  const withQuery = (q: string) => ({
    params: Promise.resolve({ locale: LOCALE, slug: SLUG }),
    searchParams: Promise.resolve({ q })
  })

  it('puts the search field in the title', async () => {
    render(await AppsPage(params()))
    const title = screen.getByRole('heading', { level: 1, name: 'Apps' }).closest('[data-slot="page-title"]')

    expect(within(title as HTMLElement).getByRole('searchbox', { name: 'Search apps' })).toBeInTheDocument()
  })

  it('narrows the rows as the reader types, and says how many are left', async () => {
    render(await AppsPage(params()))
    const title = screen.getByRole('heading', { level: 1, name: 'Apps' }).closest('[data-slot="page-title"]')
    await userEvent.type(within(title as HTMLElement).getByRole('searchbox'), 'delta')

    const list = within(screen.getByRole('list', { name: 'Apps' }))
    await waitFor(() => expect(list.getAllByRole('listitem')).toHaveLength(1))
    expect(list.getByRole('link', { name: /Delta/ })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('1 app')
  })

  it('matches the developer and the subtitle, not only the name', async () => {
    render(await AppsPage(params()))
    const title = screen.getByRole('heading', { level: 1, name: 'Apps' }).closest('[data-slot="page-title"]')
    await userEvent.type(within(title as HTMLElement).getByRole('searchbox'), 'testut')

    const list = within(screen.getByRole('list', { name: 'Apps' }))
    await waitFor(() => expect(list.queryByRole('link', { name: /Dolphin/ })).not.toBeInTheDocument())
    expect(list.getByRole('link', { name: /Delta/ })).toBeInTheDocument()
  })

  it('says that nothing matched, rather than showing an empty page', async () => {
    render(await AppsPage(params()))
    const title = screen.getByRole('heading', { level: 1, name: 'Apps' }).closest('[data-slot="page-title"]')
    await userEvent.type(within(title as HTMLElement).getByRole('searchbox'), 'zzz')

    expect(await screen.findByText('Nothing matched')).toBeInTheDocument()
    expect(screen.queryByRole('list', { name: 'Apps' })).not.toBeInTheDocument()
  })

  it('reads the query from the address, so a copied link filters the same way', async () => {
    render(await AppsPage(withQuery('clip')), { searchParams: '?q=clip' })
    const list = within(screen.getByRole('list', { name: 'Apps' }))

    expect(list.getAllByRole('listitem')).toHaveLength(1)
    expect(list.getByRole('link', { name: /Clip/ })).toBeInTheDocument()
    const title = screen.getByRole('heading', { level: 1, name: 'Apps' }).closest('[data-slot="page-title"]')
    expect(within(title as HTMLElement).getByRole('searchbox')).toHaveValue('clip')
  })

  it('keeps the empty source’s own words when there is nothing to search', async () => {
    stubCatalog({ listings: () => Promise.resolve([]) })
    render(await AppsPage(params()))

    expect(screen.getByText('No apps yet')).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = render(await AppsPage(params()))
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
