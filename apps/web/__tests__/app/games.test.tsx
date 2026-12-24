import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import EmulatorsPage, { generateMetadata as emulatorsMetadata } from '@/app/[locale]/[store]/(hub)/games/emulators/page'
import GamesPage, { generateMetadata } from '@/app/[locale]/[store]/(hub)/games/page'
import type { HubRepository } from '@/data/hub-types'
import { EMPTY, resetHub, stubHub } from '../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../helpers/match-media'
import { render } from '../helpers/render'

/** Games is a destination of its own (redesign §5): the Apps page over the games alone, with an Emulators shelf. */
vi.mock('@/data/hub', async () => {
  const helpers = await import('../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const page = (store = 'all', locale = 'en-GB') => ({
  params: Promise.resolve({ locale, store }),
  searchParams: Promise.resolve({})
})

const violationsIn = async (container: Element) => (await axe(container)).violations.map((violation) => violation.id)

beforeEach(() => {
  stubMatchMediaAtWidth(1440)
})

afterEach(() => {
  resetHub()
})

describe('/games', () => {
  it('has its large title, the hero with the wash and only games', async () => {
    const view = render(await GamesPage(page()))
    const main = screen.getByRole('main')

    expect(within(main).getByRole('heading', { level: 1, name: 'Games' })).toHaveClass('text-large-title')
    expect(main.querySelector('[data-slot="hero-carousel"] [data-slot="editorial-card"]')).not.toBeNull()
    expect(main.querySelector('[data-slot="ambient"]')).not.toBeNull()
    expect(within(main).getAllByRole('link', { name: /Delta/ }).length).toBeGreaterThan(0)
    // Clip is a utility, and new.
    expect(within(main).queryByRole('link', { name: /Clip/ })).toBeNull()
    expect(await violationsIn(view.container)).toEqual([])
  })

  it('has no chips, no tiles, and nothing about every app: no sources and no news', async () => {
    const view = render(await GamesPage(page()))

    for (const slot of ['category-chips', 'category-tiles', 'source-card', 'news-card']) {
      expect(view.container.querySelector(`[data-slot="${slot}"]`), slot).toBeNull()
    }
  })

  it('shelves the emulators first, with a way to all of them, then what is new and what the most carry', async () => {
    const view = render(await GamesPage(page()))

    expect(
      [
        ...view.container.querySelectorAll(
          '[data-slot="apps-front"] [data-slot="section-header-link"], h2[data-slot="section-header-title"]'
        )
      ]
        .filter((element) => element.tagName === 'H2')
        .map((title) => title.textContent)
    ).toEqual(['Emulators', 'New and updated', 'Carried by the most sources'])
    expect(screen.getByRole('link', { name: 'Emulators See all' })).toHaveAttribute('href', '/games/emulators')
    expect(screen.getByRole('link', { name: 'New and updated See all' })).toHaveAttribute(
      'href',
      '/apps?category=games&sort=recent'
    )
  })

  it('lights Games, and not Apps', async () => {
    render(await GamesPage(page()))
    const sections = within(screen.getByRole('navigation', { name: 'Sections' }))

    expect(sections.getByRole('link', { name: 'Games' })).toHaveAttribute('aria-current', 'page')
    expect(sections.getByRole('link', { name: 'Apps' })).not.toHaveAttribute('aria-current')
  })

  it('asks for the path’s store, and says so where it can install no game', async () => {
    const shelves = vi.fn<HubRepository['shelves']>(() => Promise.resolve([]))
    stubHub({ ...EMPTY, shelves })
    render(await GamesPage(page('pal')))

    expect(shelves).toHaveBeenCalledWith('pal', { only: 'games' })
    expect(screen.getByRole('heading', { level: 1, name: 'Games' })).toBeInTheDocument()
    expect(screen.getByText(/^No app in Games can be installed/)).toBeInTheDocument()
  })

  it('describes itself for a link preview', async () => {
    const metadata = await generateMetadata(page())

    expect(metadata.title).toBe('Games')
    expect(metadata.alternates?.canonical).toContain('/games')
  })
})

describe('/games/emulators', () => {
  it('is a title with a way back to Games and one plain list', async () => {
    const view = render(await EmulatorsPage(page()), { device: 'phone' })
    const main = screen.getByRole('main')

    expect(within(main).getByRole('heading', { level: 1, name: 'Emulators' })).toBeInTheDocument()
    expect(within(main).getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/games')
    const list = within(main).getByRole('list', { name: 'Emulators' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    expect(within(list).getByRole('link', { name: /Delta/ })).toHaveAttribute('href', '/apps/com.rileytestut.Delta')
    expect(within(screen.getByRole('navigation')).getByRole('link', { name: 'Games' })).toHaveAttribute(
      'aria-current',
      'page'
    )
    expect(await violationsIn(view.container)).toEqual([])
  })

  it('says so where the store can install none', async () => {
    const emulators = vi.fn<HubRepository['emulators']>(() => Promise.resolve([]))
    stubHub({ emulators })
    render(await EmulatorsPage(page('pal')))

    expect(emulators).toHaveBeenCalledWith('pal', 200)
    expect(screen.getByText(/^No app in Emulators can be installed/)).toBeInTheDocument()
  })

  it('describes itself for a link preview', async () => {
    expect((await emulatorsMetadata(page())).title).toBe('Emulators')
  })
})
