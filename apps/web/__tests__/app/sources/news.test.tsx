import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import NewsPage, { generateMetadata } from '@/app/[locale]/[store]/(hub)/sources/[slug]/news/page'
import { expectNotFound, NOTHING, resetCatalog, SLUG, stubCatalog } from '../../helpers/catalog'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog')
  return { repository: helpers.currentRepository }
})

const LOCALE = 'en-GB'

const params = (slug = SLUG) => ({
  params: Promise.resolve({ locale: LOCALE, store: 'all', slug }),
  searchParams: Promise.resolve({})
})

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetCatalog()
})

describe("a source's news", () => {
  it('titles the page for what it lists', async () => {
    render(await NewsPage(params()))
    expect(screen.getByRole('heading', { level: 1, name: 'News' })).toBeInTheDocument()
  })

  it('shows every item the feed carried', async () => {
    render(await NewsPage(params()))
    expect(screen.getByText('Delta 1.7 brings Nintendo DS support')).toBeInTheDocument()
    expect(screen.getByText('AltStore PAL is open in France')).toBeInTheDocument()
  })

  it('keeps every card inside its grid column, so a phone never scrolls sideways', async () => {
    const view = render(await NewsPage(params()))
    const grid = view.container.querySelector('[data-slot="news-grid"]') as HTMLElement

    expect(grid.children.length).toBeGreaterThan(0)
    for (const cell of grid.children) {
      expect(cell).toHaveClass('min-w-0')
    }
  })

  it('dates each item in words, because the page is where the locale is', async () => {
    render(await NewsPage(params()))
    expect(screen.getByText('2 September 2026')).toBeInTheDocument()
  })

  it('says so rather than rendering an empty page when a source publishes no news', async () => {
    stubCatalog({ news: () => Promise.resolve([]) })
    render(await NewsPage(params()))

    expect(screen.getByText('No news yet')).toBeInTheDocument()
  })

  it('answers 404 for a slug nobody has', async () => {
    stubCatalog(NOTHING)
    await expectNotFound(() => NewsPage(params('nobody')))
  })

  it('describes itself for a link preview', async () => {
    const metadata = await generateMetadata(params())
    expect(metadata.alternates?.canonical).toBe(`/sources/${SLUG}/news`)
  })
})

/** Milestone 4b (§19.7): the source's news, as cards on the publisher's colour with the app beneath. */
describe("a source's news under the App Store layout", () => {
  it('opens with the title and the lede', async () => {
    render(await NewsPage(params()))

    expect(screen.getByRole('heading', { level: 1, name: 'News' })).toBeInTheDocument()
    expect(screen.getByText(/STiX Apps has announced/)).toBeInTheDocument()
  })

  it('paints each card with the item’s own colour', async () => {
    const view = render(await NewsPage(params()))
    const body = view.container.querySelector<HTMLElement>('[data-slot="news-card-media"]')

    expect(body?.style.getPropertyValue('--tint')).toBe('oklch(0.42 0.1188 250)')
  })

  it('leads each card to the item’s own page, and to the source from the way back', async () => {
    const view = render(await NewsPage(params()))

    expect(screen.getByRole('link', { name: 'Delta 1.7 brings Nintendo DS support' })).toHaveAttribute(
      'href',
      `/news/${SLUG}/delta-1-7`
    )
    expect(view.container.querySelector('main [data-slot="back-link"]')).toHaveAttribute('href', `/sources/${SLUG}`)
  })

  it('covers a mature picture', async () => {
    stubCatalog({
      news: () => Promise.resolve([{ id: 'x', title: 'X', imageUrl: 'https://example.com/x.png', sensitive: true }])
    })
    const view = render(await NewsPage(params()))

    expect(view.container.querySelector('[data-slot="sensitive"] [data-slot="news-card-image"]')).not.toBeNull()
  })

  it('has no axe violations', async () => {
    const view = render(await NewsPage(params()))
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('a card without a picture on a source’s page (2026-09-07)', () => {
  it('stands the named app’s icon on the tint, and the source’s when it names none', async () => {
    const view = render(await NewsPage(params()))
    const icons = [...view.container.querySelectorAll('[data-slot="news-card-icon"]')]

    // The seed's second item has no picture and names no app.
    expect(icons).toHaveLength(1)
    expect(icons[0]?.querySelector('[data-slot="source-icon"]')).not.toBeNull()
  })

  it('calls a pinned item Pinned where the date would be', async () => {
    stubCatalog({
      news: () =>
        Promise.resolve([
          { id: 'pinned', title: 'Welcome!', date: '2050-01-02T00:00:00.000Z' },
          { id: 'dated', title: 'Dated', date: '2026-09-01T00:00:00.000Z' }
        ])
    })

    render(await NewsPage(params()))

    expect(screen.getByText('Pinned')).toBeInTheDocument()
    expect(screen.queryByText('2 January 2050')).toBeNull()
  })
})

describe('a source’s news page’s clock (ADR 0048)', () => {
  it('calls an item pinned by when the catalogue was indexed, not by when the page is rendered', async () => {
    stubCatalog({ news: () => Promise.resolve([{ id: 'x', title: 'X', date: '2026-09-04T00:00:00.000Z' }]) })
    render(await NewsPage(params()))

    expect(screen.getByText('Pinned')).toBeInTheDocument()
    expect(screen.queryByText('4 September 2026')).toBeNull()
  })
})
