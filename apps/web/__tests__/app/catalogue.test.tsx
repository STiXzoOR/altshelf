import { screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { CLIP, DELTA } from '@altshelf/constants/test-support/catalog'
import CataloguePage, { generateMetadata } from '@/app/[locale]/[store]/(hub)/catalogue/[[...list]]/page'
import type { HubRepository } from '@/data/hub-types'
import { resetHub, stubHub } from '../helpers/hub.ts'
import { render } from '../helpers/render'

/** Everything in the catalogue as one list, games too: what "See All" on Today's two shelves of apps opens. */
vi.mock('@/data/hub', async () => {
  const helpers = await import('../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const page = (list?: string[], store = 'all') => ({
  params: Promise.resolve({ locale: 'en-GB', store, ...(list === undefined ? {} : { list }) }),
  searchParams: Promise.resolve({})
})

afterEach(() => {
  resetHub()
})

describe('/catalogue', () => {
  it('is apps and games together, with Today lit, a way back to it and the orders every list has', async () => {
    const search = vi.fn<HubRepository['search']>(() =>
      Promise.resolve({ listings: [DELTA, CLIP], total: 100, nextOffset: 48 })
    )
    stubHub({ search })
    const view = render(await CataloguePage(page(['recent', '2'], 'pal')), { device: 'phone' })
    const main = within(screen.getByRole('main'))

    // No category, and none left out.
    expect(search).toHaveBeenCalledWith({ q: '', store: 'pal', sort: 'recent', offset: 48, limit: 48 })
    expect(main.getByRole('heading', { level: 1, name: 'Apps and games' })).toBeInTheDocument()
    expect(main.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/')
    expect(
      within(main.getByRole('navigation', { name: 'Sort' }))
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'))
    ).toEqual(['/catalogue', '/catalogue/recent', '/catalogue/name'])
    expect(
      within(screen.getByRole('navigation', { name: 'Tabs' })).getByRole('link', { name: 'Today' })
    ).toHaveAttribute('aria-current', 'page')
    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })

  it('has one address for each page, and none past the end', async () => {
    stubHub({ search: () => Promise.resolve({ listings: [], total: 100, nextOffset: null }) })

    await expect(CataloguePage(page(['sources']))).rejects.toMatchObject({
      digest: expect.stringContaining(';/catalogue;308;')
    })
    for (const list of [['nonsense'], ['recent', '4']]) {
      await expect(CataloguePage(page(list))).rejects.toThrow('NEXT_HTTP_ERROR_FALLBACK;404')
    }
  })

  it('says so when there is nothing in it', async () => {
    stubHub({ search: () => Promise.resolve({ listings: [], total: 0, nextOffset: null }) })
    render(await CataloguePage(page()))

    expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Sort' })).toBeNull()
  })

  it('is one page to a search engine whatever its order, and is shared with one picture', async () => {
    const metadata = await generateMetadata(page(['name']))

    expect(metadata.title).toBe('Apps and games')
    expect(metadata.alternates?.canonical).toBe('/catalogue')
    expect(metadata.openGraph?.images).toMatchObject([{ url: '/catalogue/opengraph-image' }])
    expect(await generateMetadata(page(['nonsense']))).toEqual({})
  })
})
