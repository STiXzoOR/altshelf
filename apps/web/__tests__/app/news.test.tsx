import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import News from '@/app/[locale]/[store]/(hub)/news/page'
import type { HubRepository } from '@/data/hub-types'
import { EMPTY, NEWS, resetHub, stubHub } from '../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../helpers/match-media'
import { render, renderPage } from '../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const at = (store: string) => ({
  params: Promise.resolve({ locale: 'en-GB', store }),
  searchParams: Promise.resolve({})
})
const params = at('all')

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetHub()
})

describe('the hub news page', () => {
  it('lists what sources published, newest first', async () => {
    stubHub({
      news: async () => [
        { ...NEWS[0]!, id: 'older', title: 'Older', date: '2026-01-01T00:00:00.000Z' },
        { ...NEWS[0]!, id: 'newest', title: 'Newest', date: '2026-09-02T00:00:00.000Z' }
      ]
    })
    render(await News(params))
    // Awaited: the items stream in under `Suspense` so the page can be a static shell.
    await screen.findByText('Older')

    // The order is the seam's, and the page must not resort it: the query orders by date with nulls last, and a
    // second sort here would be a second answer to the same question.
    const titles = screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)
    expect(titles).toEqual(['Older', 'Newest'])
  })

  it('keeps every card inside its grid column, so a phone never scrolls sideways', async () => {
    // A clamped line's minimum width is the whole line, and a grid column sizes to its item's minimum: without
    // `min-w-0` on the cell the first card ran to 630 pixels on a 390-pixel phone.
    render(await News(params))
    const card = (await screen.findAllByRole('heading', { level: 2 }))[0]?.closest('[data-slot="news-card"]')
    const grid = card?.closest('.grid') as HTMLElement

    expect(grid.children.length).toBeGreaterThan(0)
    for (const cell of grid.children) {
      expect(cell).toHaveClass('min-w-0')
    }
  })

  it('names the source that published each item, and links to it', async () => {
    render(await News(params))

    expect(await screen.findByRole('link', { name: 'STiX Apps' })).toHaveAttribute('href', '/sources/stix')
  })

  it('writes the date the British way, through the formatter', async () => {
    render(await News(params))

    expect(await screen.findByText('2 September 2026')).toBeInTheDocument()
  })

  it('renders the publisher’s own words untranslated', async () => {
    // §18.4: a feed's text is the publisher's and passes through. Translating it would be inventing words they
    // did not write.
    render(await News(params))

    expect(await screen.findByText('Delta 1.7 adds Nintendo DS')).toBeInTheDocument()
    expect(screen.getByText('Two screens, one app.')).toBeInTheDocument()
  })

  it('shows the empty state when no source has posted anything', async () => {
    stubHub(EMPTY)
    render(await News(params))

    expect(await screen.findByText('No news yet')).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = render(await News(params))
    await screen.findByText('Delta 1.7 adds Nintendo DS')
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

/** Milestone 4b (§19.7): news cards on the publisher's colour, with the app beneath and the source as a byline. */
describe('the hub news page under the App Store layout', () => {
  it("opens with the title alone, as the App Store's pages do", async () => {
    await renderPage(await News(params))

    expect(screen.getByRole('heading', { level: 1, name: 'News' })).toBeInTheDocument()
    expect(screen.queryByText(/have announced, newest first/)).toBeNull()
  })

  it('paints each card with the item’s own colour', async () => {
    const view = await renderPage(await News(params))
    const body = view.container.querySelector<HTMLElement>('[data-slot="news-card-media"]')

    expect(body?.style.getPropertyValue('--tint')).toMatch(/^oklch\([\d.]+ 0\.15 250\)$/)
  })

  it('puts the app’s lockup beneath an item that names one, leading to the app', async () => {
    const view = await renderPage(await News(params))
    const beneath = view.container.querySelector<HTMLElement>('[data-slot="news-card-app"]')

    expect(within(beneath as HTMLElement).getByRole('link', { name: /Delta/ })).toHaveAttribute(
      'href',
      '/apps/com.rileytestut.Delta'
    )
  })

  it('puts nothing beneath an item that names no app', async () => {
    const { bundleId: _bundleId, listing: _listing, ...general } = NEWS[0]!
    stubHub({ news: () => Promise.resolve([general]) })
    const view = await renderPage(await News(params))

    expect(view.container.querySelector('[data-slot="news-card-app"]')).toBeNull()
  })
})

describe('the hub news page under a reader’s store (ADR 0043)', () => {
  it('reads the news for the path’s store', async () => {
    const news = vi.fn<HubRepository['news']>(() => Promise.resolve(NEWS))
    stubHub({ news })

    await renderPage(await News(at('sidestore')))
    await screen.findByRole('heading', { level: 2, name: 'Delta 1.7 adds Nintendo DS' })

    expect(news).toHaveBeenCalledWith(50, 'sidestore')
  })
})

describe('a card without a picture on the hub (2026-09-07)', () => {
  it('stands the named app’s icon on the tint, and the source’s when it names none', async () => {
    // Left off rather than set to `undefined`: `exactOptionalPropertyTypes` tells the two apart.
    const { imageUrl: _image, listing: _listing, bundleId: _bundleId, ...rest } = NEWS[0]!
    const bare = { ...rest, id: 'bare', title: 'Bare' }
    stubHub({ news: () => Promise.resolve([NEWS[0]!, bare]) })

    const view = await renderPage(await News(params))
    await screen.findByRole('heading', { level: 2, name: 'Delta 1.7 adds Nintendo DS' })
    const icons = [...view.container.querySelectorAll('[data-slot="news-card-icon"]')]

    expect(icons).toHaveLength(2)
    expect(icons[0]?.querySelector('[data-slot="app-icon"]')).not.toBeNull()
    expect(icons[1]?.querySelector('[data-slot="source-icon"]')).not.toBeNull()
  })
})

describe('the hub news page’s clock (ADR 0048)', () => {
  it('calls an item pinned by when the catalogue was indexed, not by when the page is rendered', async () => {
    stubHub({ news: () => Promise.resolve([{ ...NEWS[0]!, date: '2026-09-04T00:00:00.000Z' }]) })
    render(await News(params))

    expect(await screen.findByText('Pinned')).toBeInTheDocument()
    expect(screen.queryByText('4 September 2026')).toBeNull()
  })
})
