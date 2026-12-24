import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA, DELTA_BETA } from '@altshelf/constants/test-support/catalog'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import AppPage from '@/app/[locale]/[store]/(hub)/apps/[bundleId]/page'
import { resetCatalog, stubCatalog } from '../../helpers/catalog'
import { CANONICAL, resetHub, stubHub } from '../../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render, renderPage } from '../../helpers/render'
import { chooseStore, linksOf } from '../../helpers/store'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

// The page reads the recommended source's other apps through the storefront seam, for More from the source.
vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog')
  return { repository: helpers.currentRepository }
})

vi.mock('@/lib/open-link', () => ({ openLink: vi.fn<(href: string) => void>() }))

const BUNDLE_ID = 'com.rileytestut.Delta'

const paramsFor = (bundleId: string, store = 'all') => ({
  params: Promise.resolve({ locale: 'en-GB', store, bundleId: encodeURIComponent(bundleId) }),
  searchParams: Promise.resolve({})
})

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetHub()
  resetCatalog()
  chooseStore('all')
})

describe('the canonical app page', () => {
  it('shows the canonical listing’s words, not the first carrier’s', async () => {
    render(await AppPage(paramsFor(BUNDLE_ID)))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Delta')
    expect(screen.getByText(/all-in-one emulator/)).toBeInTheDocument()
  })

  it('shows the recommended copy under available-from, and every other one behind its row', async () => {
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        carriers: [
          ...CANONICAL.carriers,
          {
            source: { ...CANONICAL.carriers[0]!.source, slug: 'other', name: 'Other Apps' },
            version: '1.6',
            canonical: false,
            labels: [],
            kinds: ['ipa'],
            installHref: `/sources/other/apps/${BUNDLE_ID}`,
            feedUrl: 'https://other.example/apps.json',
            hasPalApp: false,
            hasOtherApp: true
          }
        ]
      })
    })
    render(await AppPage(paramsFor(BUNDLE_ID)))
    const region = screen.getByRole('region', { name: 'Available from' })

    expect(within(region).getByRole('link', { name: 'STiX Apps' })).toBeInTheDocument()
    expect(within(region).getByRole('button', { name: 'Get Delta from STiX Apps' })).toBeInTheDocument()
    await userEvent.click(within(region).getByRole('button', { name: 'Listed in 1 other source' }))
    const dialog = await screen.findByRole('dialog', { name: 'Delta is in 2 sources' })

    expect(within(dialog).getByRole('link', { name: 'Other Apps' })).toHaveAttribute(
      'href',
      `/sources/other/apps/${BUNDLE_ID}`
    )
    // The one pill, as on every row: a 15px word, 30 tall, answering a finger over 44.
    for (const get of within(dialog).getAllByRole('button', { name: /^Get Delta from/ })) {
      expect(get).toHaveClass('h-7.5', 'text-body', 'after:-inset-2')
    }
    expect(
      within(dialog).getByText(
        /the source with the highest trust, then one that can be installed, then one from a source that still answers, then the newest/
      )
    ).toBeInTheDocument()
  })

  it('renders publisher text with its own lang when the feed declared one', async () => {
    // §18.4: a screen reader switches voice rather than reading German with an English one.
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        description: 'An all-in-one emulator.',
        localized: { de: { description: 'Eine Beschreibung des Emulators.' } }
      })
    })
    render(
      await AppPage({
        ...paramsFor(BUNDLE_ID),
        params: Promise.resolve({ locale: 'de', store: 'all', bundleId: BUNDLE_ID })
      })
    )

    expect(screen.getByText(/Beschreibung/).closest('[lang]')).toHaveAttribute('lang', 'de')
  })

  it('shows no bundle identifier anywhere on screen', async () => {
    // Constraint 11. It is a URL segment and an API field; it is never text.
    const view = render(await AppPage(paramsFor(BUNDLE_ID)))
    // What a search engine reads is in a script, and names the page's address.
    for (const script of view.container.querySelectorAll('script')) {
      script.remove()
    }

    expect(view.container.textContent).not.toContain(BUNDLE_ID)
  })

  it('404s on an unknown bundle id', async () => {
    await expect(AppPage(paramsFor('com.example.nothing'))).rejects.toThrow()
  })

  it('has no axe violations', async () => {
    const view = render(await AppPage(paramsFor(BUNDLE_ID)))
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

/** Milestone 4b (§19.7): the product page, in the App Store's order. */
describe('the canonical app page as the product page', () => {
  it('says the recommended copy’s labels on a line of their own, and what the warnings among them mean', async () => {
    localStorage.clear()
    const [carrier] = CANONICAL.carriers
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        listing: { ...CANONICAL.listing, app: { ...CANONICAL.listing.app, labels: ['mature', 'tweaked', 'beta'] } },
        // Its feed has not been read since it began to say so itself, which the listing knows and the row does not.
        carriers: [{ ...carrier!, labels: ['tweaked', 'beta'] }]
      })
    })
    const view = render(await AppPage(paramsFor(BUNDLE_ID)))
    const notice = (await screen.findByText('AltShelf recommends a copy labelled Mature and Tweaked build.')).closest(
      '[data-slot="notice-gate"]'
    ) as HTMLElement
    const facts = view.container.querySelector('[data-slot="app-facts"]') as HTMLElement
    const labels = facts.querySelector(':scope > [data-slot="lockup-labels"]') as HTMLElement
    const ribbon = view.container.querySelector('[data-slot="ribbon"]') as HTMLElement

    expect([...labels.children].map((label) => label.textContent)).toEqual(['Mature', 'Tweaked build', 'Beta'])
    expect(ribbon.compareDocumentPosition(labels) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(labels.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('says nothing of the labels of a copy it does not recommend', async () => {
    localStorage.clear()
    const [carrier] = CANONICAL.carriers
    const other = { ...carrier!, source: { ...carrier!.source, slug: 'other', name: 'Other' }, canonical: false }
    stubHub({
      canonicalApp: async () => ({ ...CANONICAL, carriers: [carrier!, { ...other, labels: ['tweaked', 'jailbreak'] }] })
    })
    const view = render(await AppPage(paramsFor(BUNDLE_ID)))

    // Delta said "Tweaked · Jailbreak" for a copy that nobody was offered.
    expect(view.container.textContent).not.toMatch(/Tweaked|jailbreak/i)
    expect(view.container.querySelector('[data-slot="app-facts"] [data-slot="lockup-labels"]')).toBeNull()
    expect(view.container.querySelector('[data-slot="notice-gate"]')).toBeNull()
  })

  it('says since when the recommended source could not be read', async () => {
    const [carrier] = CANONICAL.carriers
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        lastReachedAt: '2026-10-03T00:00:00.000Z',
        carriers: [{ ...carrier!, source: { ...carrier!.source, health: 'unreachable' } }]
      })
    })
    render(await AppPage(paramsFor(BUNDLE_ID)))

    expect(
      screen.getByText('AltShelf couldn’t read STiX Apps since 3 October 2026. Showing what it last said.')
    ).toBeInTheDocument()
  })

  it('opens with the hero: the name, the subtitle, who it is from, Get and the link to copy', async () => {
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)), { device: 'phone' })
    const hero = view.container.querySelector<HTMLElement>('[data-slot="hero"]')!
    const meta = hero.querySelector('[data-slot="hero-meta"]')

    expect(hero.querySelector('h1')).toHaveTextContent('Delta')
    expect(hero).toHaveTextContent('Classic games, one app')
    expect(meta).toHaveTextContent('STiX Apps · Riley Testut')
    expect(within(hero).getByRole('link', { name: 'STiX Apps' })).toHaveAttribute('href', '/sources/stix')
    expect(within(hero).getByRole('button', { name: 'Get Delta' })).toHaveAttribute('aria-haspopup', 'dialog')
    expect(hero.querySelector('[data-slot="hero-note"]')).toHaveTextContent('Opens in the installer you choose')
    expect(within(hero).getByRole('button', { name: 'Copy link' })).toBeInTheDocument()
    expect(within(hero).getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/games')
  })

  it('keeps the dot with what comes before it, so no line of a phone’s header begins with one', async () => {
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)), { device: 'phone' })
    const dot = [...view.container.querySelectorAll('[data-slot="hero-meta"] span')].find((part) =>
      part.textContent?.includes('·')
    )

    expect(dot).toHaveClass('whitespace-nowrap')
    expect(dot?.textContent).toMatch(/·$/)
    // The spaces are characters and not a gap, or the line could break before the dot.
    expect(dot?.textContent?.startsWith('\u00A0')).toBe(true)
  })

  it('marks an official source, and names a developer once who is also the source', async () => {
    const [carrier] = CANONICAL.carriers
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        carriers: [{ ...carrier!, source: { ...carrier!.source, name: 'Riley Testut', trust: 'official' } }]
      })
    })
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)))
    const meta = view.container.querySelector<HTMLElement>('[data-slot="hero-meta"]')!

    expect(within(meta).getByRole('img', { name: 'Official' })).toBeInTheDocument()
    expect(meta.textContent?.trim()).toBe('Riley Testut')
  })

  it('says which store it needs where only one can have it', async () => {
    const [carrier] = CANONICAL.carriers
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        listing: { ...CANONICAL.listing, kinds: ['pal'] },
        carriers: [{ ...carrier!, kinds: ['pal'], hasPalApp: true, hasOtherApp: false }]
      })
    })
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)))

    expect(view.container.querySelector('[data-slot="hero-note"]')).toHaveTextContent('Needs AltStore PAL')
  })

  it.each([
    ['games', '/games', 'Games'],
    ['utilities', '/apps', 'Apps']
  ])('leads back, for a reader from elsewhere, where its breadcrumbs start: %s', async (category, href, name) => {
    stubHub({ canonicalApp: () => Promise.resolve({ ...CANONICAL, category }) })
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)), { device: 'phone' })
    const data = [...view.container.querySelectorAll('script[type="application/ld+json"]')]
      .map((script) => script.textContent)
      .join('')

    // In the header, and in the bar that comes when it has gone.
    const links = screen.getAllByRole('link', { name: 'Back' })
    expect(links.map((link) => link.getAttribute('href'))).toEqual([href, href])
    expect(data).toContain(`"name":"${name}","item":"https://altshelf.app${href}"`)
  })

  it('has a bar for a phone once the header has gone, with the name and the same Get, outside the header', async () => {
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)), { device: 'phone' })
    const bar = view.container.querySelector('[data-slot="product-bar"]') as HTMLElement

    // The header clips what is in it, and a bar inside would leave with it.
    expect(bar.closest('[data-slot="hero"]')).toBeNull()
    expect(within(bar).getByText('Delta')).toBeInTheDocument()
    expect(within(bar).getByRole('button', { name: 'Get Delta' })).toHaveAttribute('aria-haspopup', 'dialog')
    expect(within(bar).getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/games')
  })

  it('paints the publisher’s colour on the hero', async () => {
    stubHub({ canonicalApp: async () => ({ ...CANONICAL, listing: DELTA_BETA }) })
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)))
    const hero = view.container.querySelector('[data-slot="hero"]') as HTMLElement

    expect(hero.style.getPropertyValue('--tint')).not.toBe('')
  })

  it('carries its sections in the approved order', async () => {
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        screenshots: DELTA.app.screenshots ?? [],
        privacy: { NSCameraUsageDescription: 'To scan.' },
        latest: { ...CANONICAL.latest, version: '1.7.1', notes: 'Nintendo DS support.' }
      })
    })
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)))
    await screen.findByRole('heading', { name: 'More from STiX Apps' })

    const slots = [
      'hero',
      'ribbon',
      'screenshots',
      'whats-new',
      'about',
      'available-from',
      'info-grid',
      'more-from',
      'report-link'
    ]
    const order = slots.map((slot) => {
      const node = view.container.querySelector(`[data-slot="${slot}"]`)
      expect(node, slot).not.toBeNull()
      return node as Element
    })
    for (let index = 1; index < order.length; index += 1) {
      expect(
        order[index - 1]!.compareDocumentPosition(order[index]!) & Node.DOCUMENT_POSITION_FOLLOWING,
        slots[index]
      ).toBeGreaterThan(0)
    }
  })

  it('says what is new, with the version, the date and the history link', async () => {
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        latest: { ...CANONICAL.latest, version: '1.7.1', notes: 'Nintendo DS support.' }
      })
    })
    await renderPage(await AppPage(paramsFor(BUNDLE_ID)))

    expect(screen.getByRole('heading', { name: 'What’s New' })).toBeInTheDocument()
    expect(screen.getByText('Nintendo DS support.')).toBeInTheDocument()
    expect(screen.getByText('Version 1.7.1 · 1 September 2026')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Version History What’s New' })).toHaveAttribute(
      'href',
      `/apps/${BUNDLE_ID}/versions`
    )
  })

  it('has no way to a history of one version', async () => {
    stubHub({ canonicalApp: async () => ({ ...CANONICAL, versionCount: 1 }) })
    await renderPage(await AppPage(paramsFor(BUNDLE_ID)))

    expect(screen.queryByRole('link', { name: /Version History/ })).toBeNull()
  })

  it('names what it may ask for, in words', async () => {
    stubHub({
      canonicalApp: async () => ({ ...CANONICAL, privacy: { NSCameraUsageDescription: 'To scan.' } })
    })
    await renderPage(await AppPage(paramsFor(BUNDLE_ID)))
    const information = within(screen.getByRole('region', { name: 'Information' }))

    expect(information.getByText('May ask for').nextElementSibling).toHaveTextContent('Camera')
    // What the system grants an app is nothing a reader is asked for.
    expect(screen.queryByText(/ntitlement|Debuggable/)).toBeNull()
    expect(information.getByText('Installs with').nextElementSibling).toHaveTextContent('AltStore Classic, SideStore')
  })

  it('lists the source’s other apps with the betas last', async () => {
    const named = (name: string, isBeta: boolean) => ({
      ...DELTA,
      app: { ...DELTA.app, bundleId: `org.example.${name}`, name, beta: isBeta }
    })
    stubCatalog({ listings: async () => [named('Early', true), named('Clip', false), named('Next', true)] })
    await renderPage(await AppPage(paramsFor(BUNDLE_ID)))
    const more = screen.getByRole('region', { name: 'More from STiX Apps' })

    expect([...more.querySelectorAll('[data-slot="lockup-name"]')].map((name) => name.textContent)).toEqual([
      'Clip',
      'Early',
      'Next'
    ])
  })

  it('offers more emulators beside an emulator, and nothing of the kind beside any other app', async () => {
    const first = await renderPage(await AppPage(paramsFor(BUNDLE_ID)))
    const more = within(screen.getByRole('region', { name: 'More emulators' }))
    expect(more.getByRole('link', { name: /DolphiniOS/ })).toHaveAttribute('href', '/apps/org.dolphin-emu.dolphinios')
    expect(more.queryByRole('link', { name: /^Delta/ })).toBeNull()
    // All there are is here already.
    expect(more.queryByRole('link', { name: /^See All/ })).toBeNull()
    first.unmount()

    const many = Array.from({ length: 8 }, (_, index) => ({
      ...DELTA,
      app: { ...DELTA.app, bundleId: `org.example.emulator${index}`, name: `Emulator ${index}` }
    }))
    stubHub({ emulators: async () => many })
    const second = await renderPage(await AppPage(paramsFor(BUNDLE_ID)))
    expect(screen.getByRole('link', { name: 'See All More emulators' })).toHaveAttribute('href', '/games/emulators')
    second.unmount()

    stubHub({ canonicalApp: async () => ({ ...CANONICAL, isEmulator: false }) })
    await renderPage(await AppPage(paramsFor(BUNDLE_ID)))
    expect(screen.queryByRole('region', { name: 'More emulators' })).toBeNull()
  })

  it('blurs a mature app’s screenshots', async () => {
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        listing: { ...DELTA, app: { ...DELTA.app, sensitive: true } },
        screenshots: DELTA.app.screenshots ?? []
      })
    })
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)))

    for (const shot of view.container.querySelectorAll('[data-slot="screenshot"]')) {
      expect(shot.closest('[data-slot="sensitive"]')).not.toBeNull()
    }
  })

  it('lists the information, with the recommended source as a link', async () => {
    await renderPage(await AppPage(paramsFor(BUNDLE_ID)))
    const information = screen.getByRole('region', { name: 'Information' })

    expect(within(information).getByText('Developer')).toBeInTheDocument()
    expect(within(information).getByText('Riley Testut')).toBeInTheDocument()
    expect(within(information).getByText('Compatibility')).toBeInTheDocument()
    expect(within(information).getByText('Requires iOS 15.0 or later.')).toBeInTheDocument()
    expect(within(information).getByRole('link', { name: 'STiX Apps' })).toHaveAttribute('href', '/sources/stix')
  })

  it('offers more from the recommended source, without the app itself', async () => {
    await renderPage(await AppPage(paramsFor(BUNDLE_ID)))
    const more = await screen.findByRole('region', { name: 'More from STiX Apps' })

    expect(within(more).getByRole('link', { name: /Clip/ })).toHaveAttribute('href', '/apps/com.rileytestut.Clip')
    expect(within(more).queryByRole('link', { name: /^Delta/ })).toBeNull()
  })

  it('ends with the report link', async () => {
    await renderPage(await AppPage(paramsFor(BUNDLE_ID)))

    expect(screen.getByRole('link', { name: 'Report this app' })).toHaveAttribute(
      'href',
      expect.stringContaining('issues')
    )
  })

  it('has no axe violations as the product page', async () => {
    stubHub({ canonicalApp: async () => ({ ...CANONICAL, screenshots: DELTA.app.screenshots ?? [] }) })
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)))
    await screen.findByRole('region', { name: 'More from STiX Apps' })
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})

describe('the canonical app page’s ribbon', () => {
  it('says the source, the version, the size, what it requires and the category, each with a line under it', async () => {
    const view = await renderPage(await AppPage(paramsFor(DELTA.app.bundleId)))
    const facts = [...view.container.querySelectorAll('[data-slot="ribbon-item"]')].map((item) =>
      [...item.children].map((part) => part.textContent)
    )

    expect(facts).toEqual([
      ['Source', 'STiX Apps', 'Developer'],
      ['Version', '1.7.1', '1 Sept 2026'],
      ['Size', '42', 'MB'],
      ['Requires', 'iOS 15.0', 'or later'],
      ['Category', 'Games', 'Emulator']
    ])
  })
})

describe('the canonical app page under a reader’s store (ADR 0043)', () => {
  beforeEach(() => stubScreen({ width: 390, height: 844 }))

  it('says the app is not available on a store that cannot install it, where Get was', async () => {
    // Clip is PAL only.
    chooseStore('classic')
    const [carrier] = CANONICAL.carriers
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        listing: { ...CANONICAL.listing, kinds: ['pal'] },
        carriers: [{ ...carrier!, kinds: ['pal'], hasPalApp: true, hasOtherApp: false }]
      })
    })

    const view = render(await AppPage(paramsFor(BUNDLE_ID, 'classic')))
    const hero = view.container.querySelector('[data-slot="hero"]') as HTMLElement

    expect(within(hero).queryByRole('button', { name: /^Get/ })).toBeNull()
    expect(within(hero).getByText('Not available on AltStore Classic')).toBeInTheDocument()
    expect(within(hero).getByRole('button', { name: 'Switch to AltStore PAL' })).toBeInTheDocument()
    expect(within(hero).getAllByRole('button', { name: /^Switch/ })).toHaveLength(1)
    const available = screen.getByRole('region', { name: 'Available from' })
    expect(within(available).queryByRole('button', { name: /^Get/ })).toBeNull()
  })

  it.each(['all', 'classic'] as const)(
    'says that nobody can tell where the feed does not say what the app is: %s',
    async (store) => {
      chooseStore(store)
      const [carrier] = CANONICAL.carriers
      stubHub({
        canonicalApp: async () => ({
          ...CANONICAL,
          listing: { ...CANONICAL.listing, kinds: [] },
          carriers: [{ ...carrier!, kinds: [] }]
        })
      })
      const view = render(await AppPage(paramsFor(BUNDLE_ID, store)))
      const hero = view.container.querySelector('[data-slot="hero"]') as HTMLElement

      expect(within(hero).getByText('AltShelf can’t tell which store installs this app')).toBeInTheDocument()
      expect(within(hero).queryByRole('button', { name: /^(Get|Switch)/ })).toBeNull()
      expect(within(hero).getByRole('link', { name: 'See its source' })).toHaveAttribute('href', '/sources/stix')
      expect(
        within(screen.getByRole('region', { name: 'Available from' })).queryByRole('button', { name: /^Get/ })
      ).toBeNull()
    }
  )

  it('hands Feather the recommended source’s app, and each carrier’s own under Available from', async () => {
    chooseStore('feather')
    const [carrier] = CANONICAL.carriers
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        carriers: [
          { ...carrier!, downloadUrl: 'https://cdn.example/stix.ipa' },
          {
            ...carrier!,
            source: { ...carrier!.source, slug: 'other', name: 'Other Apps' },
            canonical: false,
            downloadUrl: 'https://cdn.example/other.ipa'
          }
        ]
      })
    })

    const view = render(await AppPage(paramsFor(BUNDLE_ID, 'feather')))
    const carriers = screen.getByRole('region', { name: 'Available from' })

    expect(await linksOf(view.container.querySelector('[data-slot="product-bar"]')!)).toEqual([
      'feather://install/https://cdn.example/stix.ipa'
    ])
    expect(await linksOf(view.container.querySelector('[data-slot="hero"]')!)).toEqual([
      'feather://install/https://cdn.example/stix.ipa'
    ])
    await userEvent.click(within(carriers).getByRole('button', { name: /^Listed in/ }))
    expect(await linksOf(await screen.findByRole('dialog'))).toEqual([
      'feather://install/https://cdn.example/stix.ipa',
      'feather://install/https://cdn.example/other.ipa'
    ])
  })

  it.each([
    ['pal', 'No store can install this app from its source'],
    ['all', 'No store can install this app from its source']
  ] as const)('says that nobody takes a PAL app whose source every store refuses, under %s', async (store, line) => {
    chooseStore(store)
    const [carrier] = CANONICAL.carriers
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        carriers: [{ ...carrier!, kinds: ['pal'], hasPalApp: true, hasOtherApp: true }]
      })
    })
    const view = render(await AppPage(paramsFor(BUNDLE_ID, store)))

    expect(view.container.querySelector('[data-slot="hero"]')).toHaveTextContent(line)
    expect(view.container.querySelector('[data-slot="hero"] [data-slot="store-switch"]')).toBeNull()
  })

  it('takes another source’s copy where the recommended one is not for the store', async () => {
    chooseStore('pal')
    const [carrier] = CANONICAL.carriers
    const other = {
      ...carrier!,
      source: { ...carrier!.source, slug: 'other', name: 'Other Apps' },
      canonical: false,
      kinds: ['pal'] as const,
      feedUrl: 'https://other.example/apps.json',
      hasPalApp: true,
      hasOtherApp: false
    }
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        // As the catalogue gives it: the recommended copy's own kinds, and not the other's.
        listing: { ...CANONICAL.listing, kinds: ['ipa'] },
        carriers: [carrier!, other]
      })
    })

    const view = render(await AppPage(paramsFor(BUNDLE_ID, 'pal')))

    expect(await linksOf(view.container.querySelector('[data-slot="hero"]')!)).toEqual([
      `altstore-pal://source?url=${encodeURIComponent('https://other.example/apps.json')}`
    ])
  })

  it('has a Get where only another source’s copy can be installed, on the header and on the phone’s bar', async () => {
    const [carrier] = CANONICAL.carriers
    const other = { ...carrier!, source: { ...carrier!.source, slug: 'other', name: 'Other Apps' }, canonical: false }
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        listing: { ...CANONICAL.listing, kinds: [] },
        carriers: [{ ...carrier!, kinds: [] }, other]
      })
    })
    const view = render(await AppPage(paramsFor(BUNDLE_ID)), { device: 'phone' })

    for (const slot of ['hero', 'product-bar']) {
      const place = within(view.container.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!)
      expect(place.getByRole('button', { name: 'Get Delta' })).toBeInTheDocument()
    }
  })

  it("gets from the reader's store directly when it can install the app", async () => {
    chooseStore('sidestore')
    const view = render(await AppPage(paramsFor(BUNDLE_ID, 'sidestore')))
    const hero = view.container.querySelector('[data-slot="hero"]') as HTMLElement

    expect(within(hero).getByRole('button', { name: 'Get Delta' })).not.toHaveAttribute('aria-haspopup')
    expect(hero).toHaveTextContent('Opens in SideStore')
    expect(await linksOf(hero)).toEqual([expect.stringMatching(/^sidestore:\/\/source\?url=/)])
  })
})
