import { getTranslations } from 'next-intl/server'
import { act, type RenderResult, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import type { Listing } from '@altshelf/constants/catalog'
import { CLIP, DELTA, DOLPHIN } from '@altshelf/constants/test-support/catalog'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import SourcePage, { generateMetadata } from '@/app/[locale]/[store]/(hub)/sources/[slug]/page'
import type { CatalogRepository } from '@/data/repository'
import { rememberStore } from '@/modules/shell/store-memory'
import { StoreNews } from '@/modules/shell/store-news'
import { BUNDLE_ID, expectNotFound, NOTHING, resetCatalog, SLUG, SOURCE, stubCatalog } from '../../helpers/catalog'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'
import { chooseStore, linksOf } from '../../helpers/store'

/**
 * The tests for the `(hub)/sources/[slug]` tree.
 *
 * They live under `__tests__/app/sources/` rather than mirroring the route-group path: `(hub)` and `[slug]` are
 * both glob syntax, and a directory named for them is a directory the test runner may or may not find depending on
 * which matcher it happens to use.
 */
vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog')
  return { repository: helpers.currentRepository }
})

vi.mock('@/lib/open-link', () => ({ openLink: vi.fn<(href: string) => void>() }))

const LOCALE = 'en-GB'

const params = (slug = SLUG, store = 'all') => ({
  params: Promise.resolve({ locale: LOCALE, store, slug }),
  searchParams: Promise.resolve({})
})

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetCatalog()
})

describe('the source storefront', () => {
  it('names the source as the page heading', async () => {
    render(await SourcePage(params()))
    expect(screen.getByRole('heading', { level: 1, name: SOURCE.name })).toBeInTheDocument()
  })

  it('offers the feed address for a client that wants it typed in', async () => {
    render(await SourcePage(params()))
    expect(screen.getByText(SOURCE.feedUrl)).toBeInTheDocument()
  })

  it('shows the apps the source carries', async () => {
    render(await SourcePage(params()))
    expect(screen.getAllByRole('link', { name: /Delta/ }).length).toBeGreaterThan(0)
  })

  it('answers 404 for a slug nobody has', async () => {
    stubCatalog(NOTHING)
    await expectNotFound(() => SourcePage(params('nobody')))
  })

  it('describes itself for a link preview', async () => {
    const metadata = await generateMetadata(params())

    expect(metadata.title).toBe(SOURCE.name)
    expect(metadata.description).toBeTruthy()
    expect(metadata.alternates?.canonical).toBe(`/sources/${SLUG}`)
    expect(metadata.openGraph?.title).toBe(SOURCE.name)
  })

  it('says nothing about a source it cannot find rather than inventing a title', async () => {
    stubCatalog(NOTHING)
    const metadata = await generateMetadata(params('nobody'))

    expect(metadata.title).toBeUndefined()
  })
})

/** Milestone 4b (§19.6): the storefront's sidebar searches that source's apps. */
describe('the source page’s sidebar', () => {
  it('searches this source’s apps from the sidebar', async () => {
    render(await SourcePage(params()))

    expect(screen.getByRole('search', { name: 'Search apps' })).toHaveAttribute('action', `/sources/${SLUG}/apps`)
  })
})

/** Milestone 4c, Task 36 (§20.9): the source page is the product page, from the hero down to the last pixel. */
describe('the source page as the product page', () => {
  const ribbonOf = (view: RenderResult) => {
    const ribbon = view.container.querySelector<HTMLElement>('[data-slot="ribbon"]')
    if (ribbon === null) {
      throw new Error('no ribbon')
    }
    return ribbon
  }

  const heroOf = (view: RenderResult) => {
    const hero = view.container.querySelector<HTMLElement>('[data-slot="hero"]')
    if (hero === null) {
      throw new Error('no hero')
    }
    return within(hero)
  }

  it('opens with the product header: the name, its line, who runs it, Add with what it does, and the link to copy', async () => {
    const view = render(await SourcePage(params()), { device: 'phone' })
    const hero = heroOf(view)

    expect(view.container.querySelector('[data-slot="hero"]')).toHaveAttribute('data-variant', 'source')
    expect(hero.getByRole('heading', { level: 1, name: SOURCE.name })).toBeInTheDocument()
    expect(hero.getByText('Apps by STiX')).toBeInTheDocument()
    expect(view.container.querySelector('[data-slot="hero-meta"]')?.textContent).toBe('Developer source')
    expect(hero.getByRole('button', { name: 'Add STiX Apps' })).toHaveAttribute('aria-haspopup', 'dialog')
    expect(view.container.querySelector('[data-slot="hero-note"]')).toHaveTextContent(
      'Adds it to the installer you choose'
    )
    expect(hero.getByRole('button', { name: 'Copy link' })).toBeInTheDocument()
    // The way back is the directory, and the bar a phone gets once the header has gone offers the same Add.
    expect(hero.getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/sources')
    const bar = within(view.container.querySelector('[data-slot="product-bar"]') as HTMLElement)
    expect(bar.getByText(SOURCE.name)).toBeInTheDocument()
    expect(bar.getByRole('button', { name: 'Add STiX Apps' })).toBeInTheDocument()
    // The publisher's colour reaches the chrome, so the phone's bar is tinted with it as an app's is.
    const chrome = view.container.querySelector('[data-slot="storefront-chrome"]') as HTMLElement
    expect(chrome.style.getPropertyValue('--tint')).not.toBe('')
  })

  it('marks an official source', async () => {
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, trust: 'official' }) })
    const view = render(await SourcePage(params()))
    const meta = view.container.querySelector<HTMLElement>('[data-slot="hero-meta"]')!

    expect(meta).toHaveTextContent('Official source')
    expect(meta.querySelector('[data-slot="official-mark"]')).not.toBeNull()
  })

  const factsOf = (view: RenderResult) =>
    [...ribbonOf(view).querySelectorAll('[data-slot="ribbon-item"]')].map((item) =>
      [...item.children].map((part) => part.textContent)
    )

  it('says how much it carries, who runs it, its news, when it last changed and what opens it, each with a line under it', async () => {
    const view = render(await SourcePage(params()))

    expect(factsOf(view)).toEqual([
      ['Apps', '42', 'on the shelf'],
      ['Trust', '', 'Developer'],
      ['News', '2', 'posts'],
      ['Updated', '21 Aug', '2026'],
      ['Opens in', 'AltStore Classic', 'or 4 others']
    ])
  })

  it('says where a source for AltStore PAL alone opens, and names the reader’s store when one is chosen', async () => {
    stubCatalog({ listings: () => Promise.resolve([{ ...CLIP, kinds: ['pal'] }]) })
    const first = render(await SourcePage(params()))
    expect(factsOf(first).at(-1)).toEqual(['Opens in', 'AltStore PAL', 'in the EU, Japan and Brazil'])
    first.unmount()

    stubCatalog({ listings: () => Promise.resolve([DELTA]) })
    const second = render(await SourcePage(params(SLUG, 'sidestore')))
    expect(factsOf(second).at(-1)).toEqual(['Opens in', 'SideStore'])
  })

  it('leaves out the news and the date where there are none', async () => {
    stubCatalog({
      source: () => {
        const { lastIndexedAt: _unread, lastChangedAt: _unchanged, ...never } = SOURCE
        return Promise.resolve(never)
      },
      news: () => Promise.resolve([])
    })
    const view = render(await SourcePage(params()))

    expect(factsOf(view).map((fact) => fact[0])).toEqual(['Apps', 'Trust', 'Opens in'])
  })

  it('follows the ribbon with the featured card, the apps, the news, about and the information', async () => {
    const view = render(await SourcePage(params()))

    expect(view.container.querySelector('[data-slot="hero"] [data-slot="ribbon"]')).toBeNull()
    expect(screen.getAllByRole('heading', { level: 2 }).map((heading) => heading.textContent)).toEqual([
      'Classic games, one app',
      'Apps',
      'News',
      'About',
      'Information'
    ])
  })

  it('features one app across the page, in the source’s name', async () => {
    const view = render(await SourcePage(params()))
    const cards = view.container.querySelectorAll<HTMLElement>('[data-slot="editorial-card"]')

    expect(cards).toHaveLength(1)
    expect(cards[0]).toHaveTextContent('Featured by STiX Apps')
    expect(within(cards[0]!).getByRole('button', { name: 'Get Delta' })).toBeInTheDocument()
    expect(view.container.querySelector('[data-slot="hero-carousel"]')).toBeNull()
  })

  it('says since when it could not be read, under the ribbon', async () => {
    stubCatalog({
      source: () => Promise.resolve({ ...SOURCE, health: 'unreachable', lastReachedAt: '2026-10-03T00:00:00.000Z' })
    })
    const view = render(await SourcePage(params()))
    const line = screen.getByText('AltShelf couldn’t read this source since 3 October 2026. Showing what it last said.')

    expect(ribbonOf(view).compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('paints nothing from the icon of a source that calls itself nsfw, though no reviewer has flagged it', async () => {
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, flags: [], sensitive: true }) })
    const view = render(await SourcePage(params()))

    expect(view.container.querySelector('[data-slot="hero"]')).not.toBeNull()
    expect(view.container.querySelector('[data-slot="hero-art"]')).toBeNull()
  })

  it('labels what a reviewer flagged, on a line of its own under the ribbon', async () => {
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, trust: 'unverified', flags: ['nsfw', 'tweaked'] }) })
    const view = render(await SourcePage(params()))
    const labels = view.container.querySelector('[data-slot="source-facts"] > [data-slot="lockup-labels"]')

    expect([...labels!.children].map((label) => label.textContent)).toEqual(['Mature', 'Tweaked build'])
  })

  it('explains the trust and the labels in one line under the ribbon, dismissed with Got it (2026-09-07)', async () => {
    localStorage.clear()
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, trust: 'unverified', flags: ['nsfw', 'tweaked'] }) })
    const view = render(await SourcePage(params()))

    const line = await screen.findByText(
      'Nobody has reviewed who publishes this source. It is labelled Mature and Tweaked build.'
    )
    const gate = line.closest('[data-slot="notice-gate"]') as HTMLElement
    expect(view.container.querySelectorAll('[data-slot="notice-gate"]')).toHaveLength(1)
    expect(ribbonOf(view).compareDocumentPosition(gate) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(within(gate).getByRole('button', { name: 'Got it' })).toBeInTheDocument()
  })

  it('explains an unverified publisher alone, and a label alone, in the words for each', async () => {
    localStorage.clear()
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, trust: 'unverified', flags: [] }) })
    const first = render(await SourcePage(params()))
    expect(await screen.findByText('Nobody has reviewed who publishes this source.')).toBeInTheDocument()
    first.unmount()

    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, flags: ['jailbreak'] }) })
    render(await SourcePage(params()))
    expect(await screen.findByText('This source is labelled Needs a jailbreak.')).toBeInTheDocument()
  })

  it('explains a source that is mature by its own word alone, as its badge says', async () => {
    localStorage.clear()
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, sensitive: true, flags: [] }) })
    const view = render(await SourcePage(params()))

    const line = await screen.findByText('This source is labelled Mature.')
    expect(line.closest('[data-slot="notice-gate"]')).toHaveAttribute('data-notices', 'nsfw')
    expect(view.container.querySelector('[data-slot="source-facts"] [data-slot="lockup-label"]')).toHaveTextContent(
      'Mature'
    )
  })

  it('shows no line for a reviewed, unflagged source', async () => {
    localStorage.clear()
    const view = render(await SourcePage(params()))
    await screen.findByRole('heading', { level: 1, name: SOURCE.name })

    expect(view.container.querySelector('[data-slot="notice-gate"]')).toBeNull()
  })

  it('puts no store control on the page: the store is the sidebar’s, a cookie the server reads (ADR 0043)', async () => {
    const view = render(await SourcePage(params()))

    expect(view.container.querySelector('[data-slot="source-store-switch"]')).toBeNull()
    expect(screen.queryByRole('group', { name: 'Store' })).toBeNull()
  })

  it('features the first the publisher chose that there is a Get for', async () => {
    const { kinds: _kinds, ...rest } = DELTA
    const nowhere = { ...rest, kinds: [], app: { ...DELTA.app, bundleId: 'org.example.deb', name: 'Tweak' } }
    stubCatalog({
      source: () => Promise.resolve({ ...SOURCE, featuredApps: ['org.example.deb', BUNDLE_ID] }),
      listings: () => Promise.resolve([nowhere, DELTA, CLIP])
    })
    const view = render(await SourcePage(params()))
    const card = view.container.querySelector<HTMLElement>('[data-slot="editorial-card"]')!

    expect(within(card).getByRole('link')).toHaveAttribute(
      'href',
      `/sources/${SLUG}/apps/${encodeURIComponent(BUNDLE_ID)}`
    )
  })

  it('features the first app with screenshots when the publisher chose none, and nothing when nothing has any', async () => {
    const none = { ...SOURCE, featuredApps: [] }
    stubCatalog({ source: () => Promise.resolve(none), listings: () => Promise.resolve([CLIP, DELTA]) })
    const first = render(await SourcePage(params()))
    const card = first.container.querySelector('[data-slot="editorial-card"]')
    expect(card).toHaveTextContent('Delta')
    // Nobody featured it, so nothing says that somebody did.
    expect(card).toHaveTextContent('From STiX Apps')
    expect(card).not.toHaveTextContent('Featured by')
    first.unmount()

    stubCatalog({ source: () => Promise.resolve(none), listings: () => Promise.resolve([CLIP, DOLPHIN]) })
    const second = render(await SourcePage(params()))
    expect(second.container.querySelector('[data-slot="editorial-card"]')).toBeNull()
  })

  it('chooses none for a source that no longer answers, whose pictures have mostly gone with it', async () => {
    stubCatalog({
      source: () => Promise.resolve({ ...SOURCE, featuredApps: [], health: 'unreachable', isSilent: true }),
      listings: () => Promise.resolve([DELTA])
    })
    const view = render(await SourcePage(params()))

    expect(view.container.querySelector('[data-slot="editorial-card"]')).toBeNull()
  })

  it('has no card on a mature source, nor for a mature app, whose artwork would be a blur', async () => {
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, sensitive: true }) })
    const first = render(await SourcePage(params()))
    expect(first.container.querySelector('[data-slot="editorial-card"]')).toBeNull()
    first.unmount()

    const mature = { ...DELTA, app: { ...DELTA.app, sensitive: true } }
    stubCatalog({ listings: () => Promise.resolve([mature]) })
    const second = render(await SourcePage(params()))
    expect(second.container.querySelector('[data-slot="editorial-card"]')).toBeNull()
  })

  it('makes no card of what would be an empty field: no picture to load and no colour of its own', async () => {
    const { tint: _tint, ...plain } = DELTA.app
    const listed = (app: typeof DELTA.app) => ({
      source: () => Promise.resolve({ ...SOURCE, health: 'degraded' as const, isSilent: true }),
      listings: () => Promise.resolve([{ ...DELTA, app }])
    })
    stubCatalog(listed(plain))
    const first = render(await SourcePage(params()))
    expect(first.container.querySelector('[data-slot="editorial-card"]')).toBeNull()
    first.unmount()

    // With a colour of its own it is a card without pictures, which is one all the same.
    stubCatalog(listed({ ...DELTA.app, tint: 'oklch(0.6 0.2 20)' }))
    const second = render(await SourcePage(params()))
    expect(second.container.querySelector('[data-slot="editorial-card"]')).not.toBeNull()
    // Its screenshots went with the source, and would keep its icon off the card.
    expect(second.container.querySelector('[data-slot="editorial-card-shots"]')).toBeNull()
  })

  it('keeps the pictures of a source that failed once, which may answer tomorrow', async () => {
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, health: 'degraded' }) })
    const view = render(await SourcePage(params()))

    expect(view.container.querySelector('[data-slot="editorial-card-shots"]')).not.toBeNull()
  })

  it.each(['example.com', 'javascript:alert(1)', 'ftp://example.com'])(
    'offers no website it cannot open: %s',
    async (website) => {
      stubCatalog({ source: () => Promise.resolve({ ...SOURCE, website }) })
      render(await SourcePage(params()))

      expect(within(screen.getByRole('region', { name: 'Information' })).queryByText('Website')).toBeNull()
    }
  )

  it('counts no store that refuses the whole source', async () => {
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, hasPalApp: true, hasOtherApp: true }) })
    const view = render(await SourcePage(params()))

    // Every store but LiveContainer looks at each app in it, and finds one that is not for it.
    expect(factsOf(view).at(-1)).toEqual(['Opens in', 'LiveContainer'])
  })

  it('describes the publisher in their own words, folded', async () => {
    render(await SourcePage(params()))
    const about = screen.getByRole('region', { name: 'About' })

    expect(about.textContent).toMatch(/A small source of emulators/)
    expect(about.querySelector('[data-slot="text-body"]')).toHaveClass('line-clamp-5')
  })

  it('shelves the news when the source has any', async () => {
    render(await SourcePage(params()))
    const news = within(screen.getByRole('region', { name: 'News' }))

    expect(news.getByText('Delta 1.7 brings Nintendo DS support')).toBeInTheDocument()
    expect(news.getByRole('link', { name: /^See All/ })).toHaveAttribute('href', `/sources/${SLUG}/news`)
  })

  // The page is kept until the next deployment, so its clock is the index's (ADR 0048).
  it('calls an item pinned by when the catalogue was indexed, not by when the page is rendered', async () => {
    stubCatalog({ news: () => Promise.resolve([{ id: 'x', title: 'X', date: '2026-09-04T00:00:00.000Z' }]) })
    render(await SourcePage(params()))

    expect(within(screen.getByRole('region', { name: 'News' })).getByText('Pinned')).toBeInTheDocument()
  })

  it('shelves no news when there is none', async () => {
    stubCatalog({ news: () => Promise.resolve([]) })
    render(await SourcePage(params()))

    expect(screen.queryByRole('region', { name: 'News' })).not.toBeInTheDocument()
  })

  it('lists the first nine apps as rows, with the way to all of them when there are more', async () => {
    const many = Array.from({ length: 15 }, (_, index) => ({
      ...DELTA,
      app: { ...DELTA.app, bundleId: `com.example.app${index}`, name: `App ${index}` }
    }))
    stubCatalog({ listings: () => Promise.resolve(many) })
    const first = render(await SourcePage(params()))
    const apps = within(screen.getByRole('region', { name: 'Apps' }))
    expect(apps.getAllByRole('link', { name: /^App \d+/ })).toHaveLength(9)
    expect(apps.getByRole('link', { name: /^See All/ })).toHaveAttribute('href', `/sources/${SLUG}/apps`)
    first.unmount()

    stubCatalog({ listings: () => Promise.resolve([DELTA]) })
    render(await SourcePage(params()))
    expect(within(screen.getByRole('region', { name: 'Apps' })).queryByRole('link', { name: /^See All/ })).toBeNull()
  })

  it('says who runs it in the words of its trust level, and when it was last read', async () => {
    render(await SourcePage(params()))
    const information = within(screen.getByRole('region', { name: 'Information' }))
    const said = information
      .getAllByRole('term')
      .map((term) => [term.textContent, term.nextElementSibling?.textContent])

    expect(said).toEqual([
      ['Run by', 'The apps’ own developer'],
      ['Apps', '42'],
      ['Last read', '3 September 2026'],
      ['Website', 'example.invalid']
    ])
    expect(information.getByRole('link', { name: /example\.invalid/ })).toHaveAttribute('href', SOURCE.website)
    // The feed address, with its copy control: the one line a client needs typed in.
    expect(information.getByText(SOURCE.feedUrl)).toBeInTheDocument()
    expect(information.getByRole('button', { name: /Copy the feed address/ })).toBeInTheDocument()
  })

  it.each([
    ['official', 'AltStore or SideStore themselves'],
    ['community', 'Someone who collects apps by many developers'],
    ['unverified', 'Not reviewed yet']
  ] as const)('claims nothing more of an %s source than its reviewer did', async (trust, words) => {
    stubCatalog({ source: () => Promise.resolve({ ...SOURCE, trust }) })
    render(await SourcePage(params()))

    expect(within(screen.getByRole('region', { name: 'Information' })).getByText(words)).toBeInTheDocument()
  })

  it('ends with the report link', async () => {
    render(await SourcePage(params()))

    expect(screen.getByRole('link', { name: 'Report this source' })).toHaveAttribute(
      'href',
      expect.stringContaining('issues')
    )
  })

  it('shows the hero and one empty state for a source with nothing in it', async () => {
    stubCatalog({ listings: () => Promise.resolve([]), news: () => Promise.resolve([]) })
    const view = render(await SourcePage(params()))

    expect(heroOf(view).getByRole('heading', { level: 1, name: SOURCE.name })).toBeInTheDocument()
    expect(screen.getByText('No apps yet')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Add this source anyway' })).toHaveAttribute('aria-haspopup', 'dialog')
    expect(screen.queryByRole('region', { name: 'Apps' })).not.toBeInTheDocument()
  })

  it('has no axe violations', async () => {
    const view = render(await SourcePage(params()))
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('the source storefront under a reader’s store (ADR 0043)', () => {
  it('reads the listings for the path’s store, and counts them in the ribbon and the sidebar', async () => {
    const listings = vi.fn<CatalogRepository['listings']>(() => Promise.resolve([DELTA, CLIP, DOLPHIN]))
    stubCatalog({ listings })
    const view = render(await SourcePage(params(SLUG, 'pal')))

    expect(listings).toHaveBeenCalledWith(SLUG, 'pal')
    // The feed says 42; under a store the count is what the store can install, and the three are what it answered.
    const apps = view.container.querySelector('[data-slot="ribbon-item"]')
    expect([...apps!.children].map((part) => part.textContent)).toEqual(['Apps', '3', 'on the shelf'])
  })

  describe('a store that refuses the source', () => {
    const PAL_APP: Listing = { ...CLIP, kinds: ['pal'] }
    const IPA_APP: Listing = { ...DELTA, kinds: ['ipa'] }
    const heroUnder = async (
      store: 'pal' | 'classic' | 'sidestore' | 'feather',
      holds: Pick<typeof SOURCE, 'hasPalApp' | 'hasOtherApp'>,
      all: readonly Listing[]
    ) => {
      stubCatalog({
        source: () => Promise.resolve({ ...SOURCE, ...holds }),
        listings: (_slug: string, asked: string) =>
          Promise.resolve(
            asked === 'all' ? all : all.filter((listing) => listing.kinds.includes(store === 'pal' ? 'pal' : 'ipa'))
          )
      })
      chooseStore(store)
      const view = render(await SourcePage(params(SLUG, store)))
      const hero = view.container.querySelector<HTMLElement>('[data-slot="hero"]')!

      expect(screen.queryByRole('button', { name: /^Add / })).toBeNull()
      return {
        hero,
        switches: [...hero.querySelectorAll('[data-slot="store-switch"]')].map((one) => one.getAttribute('aria-label'))
      }
    }
    const ALL_BUT_PAL = ['AltStore Classic', 'SideStore', 'Feather', 'LiveContainer'].map((name) => `Switch to ${name}`)

    it.each([
      ['classic', 'AltStore Classic'],
      ['sidestore', 'SideStore'],
      ['feather', 'Feather']
    ] as const)('leads from %s to PAL where all of it is PAL', async (store, name) => {
      const page = await heroUnder(store, { hasPalApp: true, hasOtherApp: false }, [PAL_APP])

      expect(page.hero).toHaveTextContent(`Not available on ${name}`)
      expect(page.switches).toEqual(['Switch to AltStore PAL'])
    })

    it.each([
      ['none of it is PAL', IPA_APP],
      ['nobody knows what installs its app', { ...DELTA, kinds: [] }]
    ])('leads from PAL to the others where %s', async (_case, listing) => {
      const page = await heroUnder('pal', { hasPalApp: false, hasOtherApp: true }, [listing])

      expect(page.hero).toHaveTextContent('Not available on AltStore PAL')
      expect(page.switches).toEqual(ALL_BUT_PAL)
    })

    it('leads to LiveContainer alone where it holds both', async () => {
      const page = await heroUnder('classic', { hasPalApp: true, hasOtherApp: true }, [PAL_APP, IPA_APP])

      expect(page.hero).toHaveTextContent('Not available on AltStore Classic')
      expect(page.switches).toEqual(['Switch to LiveContainer'])
    })

    it('says so in German too', async () => {
      const t = await getTranslations({ locale: 'de', namespace: 'app' })

      expect(t('unavailableOn', { store: 'Feather' })).toBe('Nicht verfügbar für Feather')
      expect(t('switchTo', { store: 'AltStore PAL' })).toBe('Zu AltStore PAL wechseln')
      expect(t('refused')).toBe('Kein Store kann diese App aus ihrer Quelle installieren')
    })
  })

  it('says that nothing in it is for the reader’s store, and switches to one that it is for', async () => {
    stubCatalog({
      listings: (_slug: string, store: string) =>
        Promise.resolve(store === 'pal' ? [] : [{ ...DELTA, kinds: ['ipa'] }]),
      news: () => Promise.resolve([])
    })
    chooseStore('pal')
    const view = render(await SourcePage(params(SLUG, 'pal')), { device: 'phone' })
    const hero = within(view.container.querySelector<HTMLElement>('[data-slot="hero"]')!)

    expect(hero.getByText('Not available on AltStore PAL')).toBeInTheDocument()
    expect(hero.getByRole('button', { name: 'Switch to SideStore' })).toBeInTheDocument()
    expect(view.container.querySelector('[aria-label="Add STiX Apps"]')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Add this source anyway' })).toBeNull()
    expect(view.container.querySelector('[data-slot="ribbon"]')).not.toHaveTextContent('Opens in')
    expect(screen.getByText('Nothing here for AltStore PAL')).toBeInTheDocument()
    expect(screen.queryByText('No apps yet')).toBeNull()
  })

  it('says that nobody knows which store installs apps of no known kind, and shows them, with Add', async () => {
    const unknown = { ...DELTA, kinds: [] }
    stubCatalog({ listings: (_slug: string, store: string) => Promise.resolve(store === 'all' ? [unknown] : []) })
    chooseStore('sidestore')
    const view = render(await SourcePage(params(SLUG, 'sidestore')))

    expect(screen.getByText('AltShelf can’t tell which store installs this app')).toBeInTheDocument()
    const apps = within(screen.getByRole('region', { name: 'Apps' }))
    expect(apps.getByRole('link', { name: /Delta/ })).toBeInTheDocument()
    expect(apps.queryByRole('button', { name: /^Get/ })).toBeNull()
    expect(screen.getByRole('button', { name: 'Add STiX Apps' })).toBeInTheDocument()
    expect(screen.queryByText(/can’t install/)).toBeNull()
    expect(view.container.querySelector('[data-slot="ribbon"]')).not.toHaveTextContent('Opens in')
    expect(
      [...view.container.querySelector('[data-slot="ribbon-item"]')!.children].map((part) => part.textContent)
    ).toEqual(['Apps', '1', 'on the shelf'])
  })

  describe('what the reader’s store leaves out', () => {
    const app = (name: string, kinds: readonly ('ipa' | 'pal')[]) => ({
      ...DELTA,
      kinds,
      app: { ...DELTA.app, bundleId: `com.${name}`, name }
    })
    const show = async (
      all: readonly ReturnType<typeof app>[],
      store: 'pal' | 'sidestore' | 'all',
      isMixed = false
    ) => {
      const kind = store === 'pal' ? 'pal' : 'ipa'
      stubCatalog({
        source: () => Promise.resolve({ ...SOURCE, appCount: all.length, hasPalApp: isMixed, hasOtherApp: isMixed }),
        listings: (_slug: string, asked: string) =>
          Promise.resolve(asked === 'all' ? all : all.filter((listing) => listing.kinds.includes(kind)))
      })
      if (store !== 'all') {
        chooseStore(store)
      }
      render(await SourcePage(params(SLUG, store)))
      const apps = within(screen.getByRole('region', { name: 'Apps' }))
      const switches = apps.queryAllByRole('button').map((button) => button.getAttribute('aria-label') ?? '')

      return { apps, switches: switches.filter((label) => /^(Switch|Show)/.test(label)) }
    }

    it('counts what nobody can tell about, with the switch to every store', async () => {
      const page = await show([app('a', ['ipa']), app('b', []), app('c', [])], 'sidestore')
      const line = page.apps.getByText('AltShelf can’t tell which store installs 2 more')

      expect(page.apps.getAllByRole('listitem')).toHaveLength(1)
      expect(page.apps.getByRole('list').compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
      expect(page.switches).toEqual(['Show every store'])
    })

    it('counts what is for other stores, with the switch to each that takes the source', async () => {
      const page = await show([app('a', ['pal']), app('b', ['ipa'])], 'pal', true)

      expect(page.apps.getByText('1 more is for other stores')).toBeInTheDocument()
      // The others take no source with a PAL app in it.
      expect(page.switches).toEqual(['Switch to LiveContainer'])
    })

    it('says both in one line, with one row of switches', async () => {
      const page = await show(
        [app('a', ['ipa']), app('b', ['pal']), app('c', ['pal']), app('d', [])],
        'sidestore',
        true
      )

      expect(
        page.apps.getByText('2 more are for other stores, and AltShelf can’t tell which store installs 1 other')
      ).toBeInTheDocument()
      // PAL takes no source with an app in it that is not for PAL.
      expect(page.switches).toEqual(['Show every store'])
      expect(page.apps.getByRole('button', { name: 'Show every store' })).toHaveTextContent('Show every store')
    })

    it('names each switch by its store alone where there are several', async () => {
      const page = await show([app('a', ['pal']), app('b', ['ipa']), app('c', [])], 'pal')

      expect(page.switches).toHaveLength(5)
      expect(page.apps.getByRole('button', { name: 'Switch to Feather' }).textContent).toBe('Feather')
      expect(page.apps.getByRole('button', { name: 'Show every store' }).textContent).toBe('Every store')
    })

    it('still leads to the stores that work when the one app it shows is of no known kind', async () => {
      const page = await show([app('a', []), app('b', ['ipa']), app('c', ['ipa'])], 'pal')

      expect(page.apps.getByText('AltShelf can’t tell which store installs this app')).toBeInTheDocument()
      expect(page.apps.getAllByRole('listitem')).toHaveLength(1)
      expect(page.apps.getByText('2 more are for other stores')).toBeInTheDocument()
      expect(page.switches).toEqual([
        'Switch to AltStore Classic',
        'Switch to SideStore',
        'Switch to Feather',
        'Switch to LiveContainer'
      ])
      expect(screen.getByRole('button', { name: 'Add STiX Apps' })).toBeInTheDocument()
    })

    it('is where the focus comes back to, and says what a switch brought', async () => {
      const news = render(<StoreNews />)
      act(() => rememberStore('sidestore'))
      const page = await show([app('a', ['ipa']), app('b', [])], 'sidestore')

      expect(screen.getByRole('region', { name: 'Apps' })).toHaveAttribute('data-slot', 'source-apps')
      expect(screen.getByRole('region', { name: 'Apps' })).toHaveAttribute('tabindex', '-1')
      expect(page.switches).toHaveLength(1)
      expect(within(news.container).getByRole('status')).toHaveTextContent(
        '1 app. AltShelf can’t tell which store installs 1 more'
      )
    })

    it('leaves nothing out under every store', async () => {
      const page = await show([app('a', ['ipa']), app('b', ['pal']), app('c', [])], 'all')

      expect(page.apps.getAllByRole('listitem')).toHaveLength(3)
      expect(page.switches).toEqual([])
      expect(screen.queryByText(/more|other stores/)).toBeNull()
    })
  })

  it('adds the source to LiveContainer from the header, from a phone’s bar and from the empty state', async () => {
    stubCatalog({ listings: () => Promise.resolve([]), news: () => Promise.resolve([]) })
    chooseStore('livecontainer')
    stubScreen({ width: 390, height: 844 })
    const view = render(await SourcePage(params(SLUG, 'livecontainer')))

    const add = `livecontainer://source?url=${encodeURIComponent(SOURCE.feedUrl)}`
    expect(await linksOf(view.container)).toEqual([add, add, add])
  })
})

describe('the room a source page is laid out in', () => {
  it('keeps its body to the measure, which its shelves count on to reach the edges of a wide screen', async () => {
    const view = render(await SourcePage(params()))

    expect(view.container.querySelector('[data-slot="source-detail"]')).toHaveClass('mx-auto', 'max-w-(--measure)')
  })
})
