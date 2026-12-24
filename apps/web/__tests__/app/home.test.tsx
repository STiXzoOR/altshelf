import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import type { Listing } from '@altshelf/constants/catalog'
import { CLIP, DELTA, STIX } from '@altshelf/constants/test-support/catalog'
import Home from '@/app/[locale]/[store]/(hub)/page'
import type { HubRepository, TodayFront } from '@/data/hub-types'
import { tintPair } from '@/lib/tint'
import { EMPTY, NEWS, resetHub, stubHub, TODAY } from '../helpers/hub.ts'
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

/** What is on the page, from the top: each card by what it is, and each shelf by its title. */
const orderOf = (container: HTMLElement): (string | null | undefined)[] =>
  [
    ...container.querySelectorAll<HTMLElement>(
      '[data-slot="editorial-card"], [data-slot="picks-card"], [data-slot="source-spotlight"], [data-slot="section-header-title"]'
    )
  ].map((part) => (part.tagName === 'ARTICLE' ? part.dataset['slot'] : part.textContent))

const slotIn = (container: Element, slot: string): HTMLElement => {
  const part = container.querySelector<HTMLElement>(`[data-slot="${slot}"]`)
  if (part === null) {
    throw new Error(`no ${slot} rendered`)
  }
  return part
}

const stubToday = (change: Partial<TodayFront>) => stubHub({ today: () => Promise.resolve({ ...TODAY, ...change }) })

/** Today without some of its cards, as the data layer leaves one out that nothing qualifies for. */
const without = (...cards: ('app' | 'feature' | 'picks' | 'spotlight')[]): TodayFront => {
  const front = { ...TODAY }
  for (const card of cards) {
    delete front[card]
  }
  return front
}

/** Today (redesign §7.6), in the approved pictures' order. Every card and every shelf is the data layer's choice. */
describe('the home page', () => {
  it('says the day of the last index run over its title, whatever day it is read on', async () => {
    const view = await renderPage(await Home(params))

    expect(slotIn(view.container, 'page-title-eyebrow')).toHaveTextContent('Thursday 3 September')
  })

  it('says no day before the first index run', async () => {
    stubToday({ day: null })
    const view = await renderPage(await Home(params))

    expect(view.container.querySelector('[data-slot="page-title-eyebrow"]')).toBeNull()
  })

  it('has the feature, an app beside a source’s picks, what is new, the spotlight, the charts and the news', async () => {
    const view = await renderPage(await Home(params))

    expect(orderOf(view.container)).toEqual([
      'editorial-card',
      'editorial-card',
      'picks-card',
      'New and updated',
      'source-spotlight',
      'Carried by the most sources',
      'Sources to start with',
      'News'
    ])
  })

  it('leads with a news item in its source’s words and picture, and the app it is about', async () => {
    const view = await renderPage(await Home(params))
    const card = slotIn(view.container, 'editorial-card')

    expect(within(card).getByRole('heading', { level: 2 })).toHaveTextContent('Delta 1.7 adds Nintendo DS')
    expect(slotIn(card, 'editorial-card-eyebrow')).toHaveTextContent('From STiX Apps')
    expect(slotIn(card, 'editorial-card-blurb')).toHaveTextContent('Two screens, one app.')
    expect(slotIn(card, 'editorial-card-image').querySelector('img')).toHaveAttribute('fetchpriority', 'high')
    expect(within(card).getByRole('button', { name: 'Get Delta' })).toBeInTheDocument()
    // Across the page: its picture over its words, and beside them where the card has room.
    expect(card).toHaveClass('flex', '@min-[900px]:grid')
  })

  it('paints the feature in the colour the data layer found for it', async () => {
    stubToday({ feature: { ...TODAY.feature!, tint: 'oklch(0.45 0.1 20)' } })
    const view = await renderPage(await Home(params))

    expect(slotIn(view.container, 'editorial-card').style.getPropertyValue('--tint')).toBe(
      tintPair('oklch(0.45 0.1 20)')?.tint
    )
  })

  it('gives the app beside the picks its publisher’s line for a headline', async () => {
    const view = await renderPage(await Home(params))
    const card = view.container.querySelectorAll<HTMLElement>('[data-slot="editorial-card"]')[1]!

    expect(within(card).getByRole('heading', { level: 2 })).toHaveTextContent('Multi-system emulator')
    expect(within(card).getByRole('link')).toHaveAttribute('href', '/apps/com.utmapp.UTM')
    expect(slotIn(card, 'editorial-card-eyebrow')).toHaveTextContent('Utilities')
  })

  it('says Featured on an app nobody filed, rather than Other', async () => {
    stubToday({ app: { ...TODAY.app!, app: { ...TODAY.app!.app, category: 'other' } } })
    const view = await renderPage(await Home(params))
    const card = view.container.querySelectorAll<HTMLElement>('[data-slot="editorial-card"]')[1]!

    expect(slotIn(card, 'editorial-card-eyebrow')).toHaveTextContent('Featured')
  })

  it.each([
    ['app', 'picks-card'],
    ['picks', 'editorial-card']
  ] as const)('gives the row to the other card where there is no %s', async (missing, left) => {
    stubHub({ today: () => Promise.resolve(without(missing, 'feature', 'spotlight')) })
    const view = await renderPage(await Home(params))
    const row = slotIn(view.container, 'today-pair')

    expect(row.children).toHaveLength(1)
    expect(row.firstElementChild).toHaveAttribute('data-slot', left)
    expect(row).not.toHaveClass('tablet:grid-cols-2')
  })

  it('gives the first place to the spotlight where no news item qualifies, and shows it once', async () => {
    stubHub({ today: () => Promise.resolve(without('feature')) })
    const view = await renderPage(await Home(params))

    expect(orderOf(view.container).slice(0, 4)).toEqual([
      'source-spotlight',
      'editorial-card',
      'picks-card',
      'New and updated'
    ])
    expect(view.container.querySelectorAll('[data-slot="source-spotlight"]')).toHaveLength(1)
  })

  it('has the spotlight’s source with its Add and its own words', async () => {
    const view = await renderPage(await Home(params))
    const spotlight = slotIn(view.container, 'source-spotlight')

    expect(within(spotlight).getByRole('button', { name: 'Add STiX Apps' })).toBeInTheDocument()
    expect(within(spotlight).getByText('Emulators and utilities')).toBeInTheDocument()
    expect(within(spotlight).getByText('Source spotlight')).toBeInTheDocument()
  })

  it('names the picks for the source that chose them', async () => {
    const view = await renderPage(await Home(params))
    const picks = slotIn(view.container, 'picks-card')

    expect(within(picks).getByRole('heading', { level: 2, name: 'Picks from Fringe Repo' })).toBeInTheDocument()
    expect(slotIn(picks, 'picks-card-eyebrow')).toHaveTextContent('Fringe Repo')
  })

  it('claims no choice for a source that made none', async () => {
    stubToday({ picks: { ...TODAY.picks!, isOwnChoice: false } })
    const view = await renderPage(await Home(params))

    expect(
      within(slotIn(view.container, 'picks-card')).getByRole('heading', { level: 2, name: 'Apps from Fringe Repo' })
    ).toBeInTheDocument()
  })

  it('ranks what the most sources carry, and leads from both shelves to a list with the games in it', async () => {
    await renderPage(await Home(params))
    const recent = screen.getByRole('group', { name: 'New and updated' })
    const popular = screen.getByRole('group', { name: 'Carried by the most sources' })

    expect(recent.querySelector('[data-slot="lockup-rank"]')).toBeNull()
    expect(popular.querySelector('[data-slot="lockup-rank"]')).toHaveTextContent('1')
    expect(screen.getByRole('link', { name: 'See All New and updated' })).toHaveAttribute('href', '/catalogue/recent')
    expect(screen.getByRole('link', { name: 'See All Carried by the most sources' })).toHaveAttribute(
      'href',
      '/catalogue'
    )
  })

  it('offers six sources to start with, each with its Add', async () => {
    stubToday({ topSources: Array.from({ length: 6 }, (_, index) => ({ ...STIX, slug: `stix-${index}` })) })
    await renderPage(await Home(params))
    const list = screen.getByRole('list', { name: 'Sources to start with' })

    expect(within(list).getAllByRole('listitem')).toHaveLength(6)
    expect(within(list).getAllByRole('link')[0]).toHaveAttribute('href', '/sources/stix-0')
    expect(within(list).getAllByRole('button', { name: 'Add STiX Apps' })).toHaveLength(6)
    expect(within(list).getAllByText('Developer · 42 apps')).toHaveLength(6)
    expect(screen.getByRole('link', { name: 'See All Sources to start with' })).toHaveAttribute('href', '/sources')
  })

  it('shows the news with who said it, and not the item that leads the page again', async () => {
    await renderPage(await Home(params))
    const news = screen.getByRole('group', { name: 'News' })

    expect(within(news).getByText('Fringe Repo has moved')).toBeInTheDocument()
    expect(within(news).getByText('Fringe Repo')).toBeInTheDocument()
    expect(within(news).queryByText('Delta 1.7 adds Nintendo DS')).toBeNull()
    expect(screen.getByRole('link', { name: 'See All News' })).toHaveAttribute('href', '/news')
  })

  it('does not say it again under a mirror’s name either', async () => {
    stubToday({ news: [{ ...TODAY.feature!.item, id: 'copy', sourceSlug: 'a-mirror', sourceName: 'A mirror' }] })
    await renderPage(await Home(params))

    expect(screen.queryByRole('group', { name: 'News' })).toBeNull()
  })

  it('leads each of its stories to the story’s own page, the first card too', async () => {
    await renderPage(await Home(params))

    expect(screen.getByRole('link', { name: 'Fringe Repo has moved' })).toHaveAttribute(
      'href',
      '/news/fringe/fringe-moves'
    )
    expect(
      document.querySelector('a[href="/news/stix/delta-1-7"]')?.closest('[data-slot="editorial-card"]')
    ).not.toBeNull()
  })

  it('has no News where the only item leads the page', async () => {
    stubToday({ news: [TODAY.feature!.item] })
    await renderPage(await Home(params))

    expect(screen.queryByRole('heading', { name: 'News' })).toBeNull()
  })

  it('labels a tweaked app, and blurs a mature one', async () => {
    const tweaked: Listing = { ...DELTA, app: { ...DELTA.app, labels: ['tweaked'] } }
    const mature: Listing = { ...CLIP, app: { ...CLIP.app, labels: ['mature'], sensitive: true } }
    stubToday({ newAndUpdated: [tweaked, mature] })
    await renderPage(await Home(params))
    const recent = screen.getByRole('group', { name: 'New and updated' })

    expect(within(recent).getByText('Tweaked build')).toBeInTheDocument()
    expect(recent.querySelectorAll('[data-slot="sensitive"]')).toHaveLength(1)
  })

  it('links each app to its canonical page, not to a source', async () => {
    // The hub's whole point: one app is one page whoever carries it.
    const view = await renderPage(await Home(params))

    for (const link of view.container.querySelectorAll('a[data-slot="lockup-link"]')) {
      expect(link.getAttribute('href')).toMatch(/^\/apps\//)
    }
  })

  it('has no numbers ribbon, no category tiles and no shelf for a category', async () => {
    const view = await renderPage(await Home(params))

    for (const slot of ['ribbon', 'category-tiles', 'category-tile', 'source-card']) {
      expect(view.container.querySelector(`[data-slot="${slot}"]`), slot).toBeNull()
    }
    expect(within(screen.getByRole('main')).queryByRole('heading', { name: 'Games' })).toBeNull()
  })

  it('shows the empty state when the catalogue is empty rather than an empty shelf', async () => {
    stubHub(EMPTY)
    await renderPage(await Home(params))

    expect(screen.getByText('Nothing here yet')).toBeInTheDocument()
    expect(orderOf(screen.getByRole('main'))).toEqual([])
  })

  it('has no axe violations', async () => {
    const view = await renderPage(await Home(params))
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('the front’s title', () => {
  for (const device of ['phone', 'tablet'] as const) {
    it(`has the store pill at its end on a ${device}, already saying whose page it is`, async () => {
      document.cookie = 'altshelf-store=pal; path=/'
      await renderPage(await Home(at('pal')), { device })
      const main = within(screen.getByRole('main'))
      const accessory = main.getByRole('button', { name: 'Store: PAL' }).closest('[data-slot="page-title-accessory"]')

      expect(accessory?.parentElement).toContainElement(main.getByRole('heading', { level: 1, name: 'Today' }))
      // One pill and one sheet (amendment 39): no circle for the settings beside it, and no chip on a line below.
      expect(main.getAllByRole('button', { name: /^Store:|settings/i })).toHaveLength(1)
      document.cookie = 'altshelf-store=; path=/; max-age=0'
    })
  }

  it('has none on a desktop, whose sidebar has the switcher and the settings', async () => {
    await renderPage(await Home(params))

    expect(within(screen.getByRole('main')).queryByRole('button', { name: /^Store:/ })).toBeNull()
  })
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
  it('says that the store has nothing, rather than that nobody published, when only the store is empty', async () => {
    const nothing = { day: null, newAndUpdated: [], popular: [], topSources: [], news: [] }
    stubHub({ today: () => Promise.resolve(nothing) })
    const all = await renderPage(await Home(params))
    expect(all.container).toHaveTextContent('No source has published anything')
    all.unmount()

    const pal = await renderPage(await Home(at('pal')))
    expect(pal.container).not.toHaveTextContent('No source has published anything')
    expect(pal.container.querySelector('[data-slot="empty-state"]')).not.toBeNull()
  })

  it('reads the store from the path and asks for its Today', async () => {
    const today = vi.fn<HubRepository['today']>(() => Promise.resolve(TODAY))
    stubHub({ today })
    await renderPage(await Home(at('pal')))

    expect(today).toHaveBeenCalledWith('pal')
  })

  it('has no heading for a card or a shelf the store has nothing for', async () => {
    stubHub({
      today: () => Promise.resolve({ day: '2026-09-03', newAndUpdated: [], popular: [DELTA], topSources: [], news: [] })
    })
    const view = await renderPage(await Home(at('pal')))

    expect(orderOf(view.container)).toEqual(['Carried by the most sources'])
    expect(view.container.querySelector('[data-slot="today-cards"]')).toBeNull()
  })
})
