import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA } from '@altshelf/constants/test-support/catalog'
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

  it('keeps the icon that stands for a picture inside its box, at every size', async () => {
    const { imageUrl: _image, ...bare } = NEWS[0]!
    stubHub({ news: () => Promise.resolve([{ ...bare, listing: DELTA }]) })
    const view = render(await News(params))
    const icon = view.container.querySelector('[data-slot="news-card-icon"] [data-slot="app-icon"]')

    expect(icon).toHaveClass('size-full', 'tablet:size-full', 'desktop:size-full')
    expect(icon).not.toHaveClass('size-32')
  })

  it('shows a mature source by its initial, in the line and in place of a picture', async () => {
    const source = { ...NEWS[0]!.source, flags: ['nsfw'] as const, sensitive: true as const }
    const { imageUrl: _image, ...bare } = NEWS[0]!
    stubHub({ news: () => Promise.resolve([{ ...bare, source, sensitive: true }]) })
    const view = render(await News(params))

    const icons = [...view.container.querySelectorAll('[data-slot="news-card"] [data-slot="source-icon"]')]
    expect(icons).toHaveLength(2)
    expect(icons.every((icon) => icon.textContent === 'S' && icon.querySelector('img') === null)).toBe(true)
  })

  it('keeps every card inside its grid column, so a phone never scrolls sideways', async () => {
    // A clamped line's minimum width is the whole line, and a grid column sizes to its item's minimum: without
    // `min-w-0` on the cell the first card ran to 630 pixels on a 390-pixel phone.
    render(await News(params))
    const card = (await screen.findAllByRole('heading', { level: 2 }))[0]?.closest('[data-slot="news-card"]')
    const grid = card?.closest('[data-slot="news-grid"]') as HTMLElement

    expect(grid.children.length).toBeGreaterThan(0)
    for (const cell of grid.children) {
      expect(cell).toHaveClass('min-w-0')
    }
  })

  it('says who published each item, and leads to the item’s own page', async () => {
    const view = render(await News(params))

    expect(await screen.findByRole('link', { name: 'Delta 1.7 adds Nintendo DS' })).toHaveAttribute(
      'href',
      '/news/stix/delta-1-7'
    )
    expect(view.container.querySelector('[data-slot="news-card-byline"]')).toHaveTextContent('STiX Apps')
  })

  it('covers the picture of an item from a mature source, or about a mature app', async () => {
    const picture = { ...NEWS[0]!, imageUrl: 'https://raw.githubusercontent.com/example/altsource/main/news.png' }
    stubHub({ news: async () => [picture, { ...picture, id: 'mature', sensitive: true }] })
    const view = render(await News(params))
    const cards = [...view.container.querySelectorAll('[data-slot="news-card"]')]

    expect(cards.map((card) => card.querySelector('[data-slot="sensitive"]') !== null)).toEqual([false, true])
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

/** The approved list of news: the way back, the title and its line, then cards in one, two or three columns. */
describe('the hub news page as a list', () => {
  it('has the way back to Today, the title and one line', async () => {
    const view = await renderPage(await News(params))

    expect(view.container.querySelector('[data-slot="back-link"]')).toHaveAttribute('href', '/')
    expect(screen.getByRole('heading', { level: 1, name: 'News' })).toBeInTheDocument()
    expect(screen.getByText(/have announced, newest first/)).toBeInTheDocument()
  })

  it('has one column on a phone, two on an iPad and three on a desktop', async () => {
    const view = await renderPage(await News(params))

    expect(view.container.querySelector('[data-slot="news-grid"]')).toHaveClass(
      'grid-cols-1',
      'tablet:grid-cols-2',
      'desktop:grid-cols-3'
    )
  })

  it('paints each card with the item’s own colour', async () => {
    const view = await renderPage(await News(params))
    const body = view.container.querySelector<HTMLElement>('[data-slot="news-card-media"]')

    expect(body?.style.getPropertyValue('--tint')).toBe('oklch(0.42 0.1188 250)')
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
