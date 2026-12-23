import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import Home from '@/app/[locale]/[store]/(hub)/page'
import type { HubRepository } from '@/data/hub-types'
import { EMPTY, NEWS, resetHub, stubHub } from '../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../helpers/match-media'
import { renderPage } from '../helpers/render'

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

/**
 * The front (§19.7): featured cards, the two lockup-column shelves, the top sources, a shelf per large category,
 * the latest news, the category chips and the numbers strip — in that order, every one streaming behind the
 * static shell.
 */
describe('the home page', () => {
  it("leads with a Today row — two cards, the first stretched — to canonical pages, as the App Store's Today does", async () => {
    const view = await renderPage(await Home(params))
    await screen.findByRole('group', { name: 'New and updated' })
    const row = view.container.querySelector('[data-slot="today-row"]') as HTMLElement

    expect(row).toHaveClass('today-row')
    const cards = row.querySelectorAll('[data-slot="feature-card"]')
    expect(cards.length).toBeGreaterThan(0)
    expect(cards.length).toBeLessThanOrEqual(2)
    expect(cards[0]).toHaveAttribute('href', '/apps/com.rileytestut.Delta')
    expect(cards[0]).toHaveClass('xl:h-full')
    expect(view.container.querySelector('[data-slot="today-row"] [data-slot="feature-card-row"]')).not.toBeNull()
  })

  it("spaces its sections by the App Store's 30px from sm, and 48 after the Today row", async () => {
    const view = await renderPage(await Home(params))
    await screen.findByRole('group', { name: 'New and updated' })

    const stack = view.container.querySelector('[data-slot="front-stack"]')
    // apps.apple.com: the Today row 8px under the title box on a phone, 16 from lg.
    expect(stack).toHaveClass('gap-8', 'sm:gap-7.5', 'px-6.25', 'lg:px-10', 'pt-2', 'sm:pt-6', 'lg:pt-4')
    expect(stack).not.toHaveClass('lg:gap-10', 'px-4', 'sm:px-6')
    expect(view.container.querySelector('[data-slot="today-row"]')).toHaveClass('sm:pb-4.5')
  })

  it('lays new and updated out as lockup columns, and ranks the most carried', async () => {
    await renderPage(await Home(params))

    const recent = await screen.findByRole('group', { name: 'New and updated' })
    expect(recent.querySelector('[data-slot="lockup-column"]')).not.toBeNull()
    expect(recent.querySelector('[data-slot="app-row-rank"]')).toBeNull()

    const popular = screen.getByRole('group', { name: 'Carried by the most sources' })
    expect(popular.querySelector('[data-slot="app-row-rank"]')).toHaveTextContent('1')
  })

  it('shows the top sources as chart cards into their pages', async () => {
    await renderPage(await Home(params))
    const sources = await screen.findByRole('group', { name: 'Top sources' })

    expect(sources.querySelector('[data-slot="source-card"]')).toHaveAttribute('href', '/sources/stix')
    expect(sources.querySelector('[data-slot="chart-card-rank"]')).toHaveTextContent('1')
  })

  it('titles a category shelf in the category’s words and links it into browse', async () => {
    await renderPage(await Home(params))

    expect(await screen.findByRole('group', { name: 'Games' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Games See all' })).toHaveAttribute('href', '/categories/games')
  })

  it('shows the latest news with the source as a byline', async () => {
    await renderPage(await Home(params))
    const news = await screen.findByRole('group', { name: 'Latest news' })

    expect(within(news).getByText(NEWS[0]?.title ?? '')).toBeInTheDocument()
    expect(within(news).getByRole('link', { name: 'STiX Apps' })).toHaveAttribute('href', '/sources/stix')
  })

  it('links each app to its canonical page, not to a source', async () => {
    // The hub's whole point: one app is one page whoever carries it. A link into a source page here would make
    // the home shelf an advertisement for whichever source happened to be canonical.
    await renderPage(await Home(params))
    await screen.findByRole('group', { name: 'New and updated' })

    for (const link of screen.getAllByRole('link', { name: /Delta/ })) {
      expect(link.getAttribute('href')).toMatch(/^\/apps\/com\.rileytestut\.Delta/)
    }
  })

  it('offers a tile per category the catalogue holds, into the browse page, as the App Store’s category grid', async () => {
    await renderPage(await Home(params))

    // Scoped to the page: the sidebar's Categories group links to the same place under the same name.
    const main = screen.getByRole('main')
    const games = await within(main).findByRole('link', { name: 'Games' })
    expect(games).toHaveAttribute('href', '/categories/games')
    expect(games).toHaveAttribute('data-slot', 'category-tile')
    expect(main.querySelector('[data-slot="category-tiles"]')).not.toBeNull()
  })

  it('says Featured on a card whose app has no category worth a tab, rather than Other', async () => {
    stubHub({
      shelves: async () => [{ kind: 'featured', listings: [{ ...DELTA, app: { ...DELTA.app, category: 'other' } }] }]
    })
    const view = await renderPage(await Home(params))
    await screen.findByRole('main')
    const row = view.container.querySelector('[data-slot="today-row"]') as HTMLElement

    expect(row.querySelector('[data-slot="feature-card-eyebrow"]')).toHaveTextContent('Featured')
    expect(row.querySelector('[data-slot="feature-card-eyebrow"]')).not.toHaveTextContent('Other')
  })

  it('counts the catalogue in a numbers strip, with how fresh it is', async () => {
    await renderPage(await Home(params))
    await screen.findByRole('group', { name: 'New and updated' })
    const numbers = screen.getByRole('region', { name: 'The catalogue' })

    expect(within(numbers).getByText('Sources')).toBeInTheDocument()
    expect(within(numbers).getByText('2')).toBeInTheDocument()
    expect(within(numbers).getByText('Apps')).toBeInTheDocument()
    expect(within(numbers).getByText('3')).toBeInTheDocument()
    expect(within(numbers).getByText('Updated')).toBeInTheDocument()
    // A date, because the page is kept until the next deployment and "yesterday" would not stay true.
    expect(within(numbers).getByText('3 September 2026')).toBeInTheDocument()
  })

  it('shows the empty state when the catalogue is empty rather than an empty shelf', async () => {
    stubHub(EMPTY)
    await renderPage(await Home(params))

    expect(await screen.findByText('Nothing here yet')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'New and updated' })).toBeNull()
    expect(screen.queryByRole('region', { name: 'The catalogue' })).toBeNull()
  })

  it('puts the shelves inside the main landmark', async () => {
    await renderPage(await Home(params))

    await screen.findByRole('group', { name: 'New and updated' })

    expect(within(screen.getByRole('main')).getByRole('group', { name: 'New and updated' })).toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = await renderPage(await Home(params))
    await screen.findByRole('group', { name: 'New and updated' })
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('the front’s title', () => {
  for (const device of ['phone', 'tablet'] as const) {
    it(`has the settings at its end on a ${device}, where the App Store has the account`, async () => {
      const view = await renderPage(await Home(params), { device })
      const accessory = view.container.querySelector<HTMLElement>('[data-slot="page-title-accessory"]') as HTMLElement

      expect(screen.getByRole('heading', { level: 1, name: 'Today' })).toBeInTheDocument()
      expect(within(accessory).getByRole('button', { name: 'Open settings' })).toBeInTheDocument()
    })
  }

  it('has none on a desktop, whose sidebar has them at its foot', async () => {
    const view = await renderPage(await Home(params))
    const accessory = view.container.querySelector<HTMLElement>('[data-slot="page-title-accessory"]') as HTMLElement

    expect(within(accessory).queryByRole('button')).toBeNull()
  })
})

describe('the front’s store chip', () => {
  it('says whose store the page is under the title on a phone, and opens the picker', async () => {
    const user = userEvent.setup()
    stubMatchMediaAtWidth(390)
    document.cookie = 'altshelf-store=pal; path=/'
    await renderPage(await Home(at('pal')), { device: 'phone' })
    const chip = within(screen.getByRole('main')).getByRole('button', { name: 'Store: for PAL' })

    await user.click(chip)

    const sheet = await screen.findByRole('dialog', { name: 'Get opens' })
    expect(within(sheet).getAllByRole('radio')).toHaveLength(6)
    expect(within(sheet).getByRole('radio', { name: 'PAL' })).toHaveAccessibleDescription(
      'Adds the source to AltStore PAL, which installs from it.'
    )
    document.cookie = 'altshelf-store=; path=/; max-age=0'
  })

  for (const device of ['tablet', 'desktop'] as const) {
    it(`is not on a ${device}, whose sidebar has the switcher`, async () => {
      await renderPage(await Home(params), { device })
      const main = within(screen.getByRole('main'))

      expect(main.queryByRole('button', { name: /^Store: for/ })).toBeNull()
    })
  }
})

describe('the front’s cost', () => {
  it('skips layout for every shelf below the fold until it comes near, so the page costs what is on screen', async () => {
    // The preview measured the front's blocking time at 330 ms on a fast runner and 763 ms on a slow one, with
    // layout and style a third of it: the front is the one page with sixteen hundred elements.
    const view = await renderPage(await Home(params))
    const sections = [...view.container.querySelectorAll('main section, section')]

    expect(sections.length).toBeGreaterThan(3)
    for (const section of sections.slice(1)) {
      expect(section.className).toContain('[content-visibility:auto]')
    }
    expect(sections[0]?.className).not.toContain('[content-visibility:auto]')
  })
})

describe('the home page under a reader’s store (ADR 0043)', () => {
  it('reads the store from the path and asks every read for it', async () => {
    const shelves = vi.fn<HubRepository['shelves']>(() => Promise.resolve([]))
    const categories = vi.fn<HubRepository['categories']>(() => Promise.resolve([]))
    const topSources = vi.fn<HubRepository['topSources']>(() => Promise.resolve([]))
    const news = vi.fn<HubRepository['news']>(() => Promise.resolve([]))
    stubHub({ shelves, categories, topSources, news })

    await renderPage(await Home(at('pal')))
    await screen.findByText('Nothing here yet')

    expect(shelves).toHaveBeenCalledWith('pal')
    expect(categories).toHaveBeenCalledWith('pal')
    expect(topSources).toHaveBeenCalledWith(12, 'pal')
    expect(news).toHaveBeenCalledWith(6, 'pal')
  })

  it('renders no section for a shelf the store has nothing in, and keeps the ones it has', async () => {
    stubHub({
      shelves: () =>
        Promise.resolve([
          { kind: 'featured', listings: [] },
          { kind: 'recent', listings: [] },
          { kind: 'popular', listings: [DELTA] },
          { kind: 'category', category: 'games', listings: [] }
        ]),
      topSources: () => Promise.resolve([]),
      news: () => Promise.resolve([])
    })

    const view = await renderPage(await Home(at('pal')))
    await screen.findByRole('group', { name: 'Carried by the most sources' })

    expect(screen.queryByRole('group', { name: 'New and updated' })).toBeNull()
    expect(screen.queryByRole('group', { name: 'Top sources' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Games' })).toBeNull()
    expect(screen.queryByRole('heading', { name: 'Latest news' })).toBeNull()
    expect(view.container.querySelector('[data-slot="today-row"]')).toBeNull()
  })
})

describe('the home page’s clock (ADR 0048)', () => {
  it('calls an item pinned by when the catalogue was indexed, not by when the page is rendered', async () => {
    stubHub({ news: () => Promise.resolve([{ ...NEWS[0]!, date: '2026-09-04T00:00:00.000Z' }]) })
    await renderPage(await Home(params))

    expect(await screen.findByText('Pinned')).toBeInTheDocument()
  })
})
