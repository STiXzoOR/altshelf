import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA, DELTA_BETA } from '@altshelf/constants/test-support/catalog'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import AppPage from '@/app/[locale]/[store]/(hub)/apps/[bundleId]/page'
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
  chooseStore('all')
})

describe('the canonical app page', () => {
  it('shows the canonical listing’s words, not the first carrier’s', async () => {
    render(await AppPage(paramsFor(BUNDLE_ID)))

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Delta')
    expect(screen.getByText(/all-in-one emulator/)).toBeInTheDocument()
  })

  it('lists every carrier under available-from', async () => {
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
            feedUrl: 'https://other.example/apps.json'
          }
        ]
      })
    })
    render(await AppPage(paramsFor(BUNDLE_ID)))
    const region = screen.getByRole('region', { name: 'Available from' })

    // One row per carrier. Each row carries the source's name as a link and its own Get, so links are not rows.
    expect(region.querySelectorAll('[data-slot="available-from-row"]')).toHaveLength(2)
    // The one pill, as on every row: a 15px word, 30 tall, answering a finger over 44.
    const gets = region.querySelectorAll('[data-slot="available-from-row"] button')
    expect(gets).toHaveLength(2)
    for (const get of gets) {
      expect(get).toHaveClass('h-7.5', 'text-body', 'after:-inset-2')
    }
    expect(within(region).getByRole('link', { name: 'Other Apps' })).toHaveAttribute(
      'href',
      `/sources/other/apps/${BUNDLE_ID}`
    )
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

    expect(screen.getByText(/Beschreibung/)).toHaveAttribute('lang', 'de')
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
  it('puts the recommended copy’s labels in the ribbon as Content, with one line that explains them under it', async () => {
    localStorage.clear()
    const [carrier] = CANONICAL.carriers
    stubHub({
      canonicalApp: async () => ({ ...CANONICAL, carriers: [{ ...carrier!, labels: ['mature', 'tweaked', 'beta'] }] })
    })
    const view = render(await AppPage(paramsFor(BUNDLE_ID)))
    const hero = view.container.querySelector('[data-slot="hero"]') as HTMLElement
    const notice = (await screen.findByText('AltShelf recommends a copy labelled Sensitive and Tweaked.')).closest(
      '[data-slot="notice-gate"]'
    ) as HTMLElement
    const ribbon = view.container.querySelector('[data-slot="ribbon"]') as HTMLElement
    const facts = [...ribbon.querySelectorAll('[data-slot="ribbon-item"]')].map(
      (item) => `${item.querySelector('dt')?.textContent} ${item.querySelector('dd')?.textContent}`
    )

    expect(screen.getByRole('main')).toContainElement(notice)
    expect(hero.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(ribbon.compareDocumentPosition(notice) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(notice.closest('[data-slot="app-detail"]')).not.toBeNull()
    // Beta is a fact and no warning, and the header says it.
    expect(facts.slice(0, 2)).toEqual(['Trust Developer', 'Content Sensitive · Tweaked'])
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
    expect(view.container.querySelector('[data-slot="ribbon"]')).not.toHaveTextContent('Content')
    expect(view.container.querySelector('[data-slot="notice-gate"]')).toBeNull()
    expect(view.container.querySelectorAll('[data-slot="available-from-row"] [data-slot="lockup-label"]')).toHaveLength(
      2
    )
  })

  it('opens with the hero: the name, the subtitle, the meta line, Get and Share', async () => {
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)), { device: 'phone' })
    const hero = view.container.querySelector('[data-slot="hero"]')

    expect(hero?.querySelector('h1')).toHaveTextContent('Delta')
    expect(hero).toHaveTextContent('Classic games, one app')
    expect(hero?.querySelector('[data-slot="hero-meta"]')).toHaveTextContent('Free')
    expect(hero?.querySelector('[data-slot="hero-meta"]')).toHaveTextContent('Carried by 1 source')
    expect(within(hero as HTMLElement).getByRole('button', { name: 'Get Delta' })).toHaveAttribute(
      'aria-haspopup',
      'dialog'
    )
    expect(hero?.querySelector('[data-slot="hero-note"]')).toHaveTextContent('Opens in the installer you choose')
    expect(within(hero as HTMLElement).getByRole('button', { name: 'Share' })).toBeInTheDocument()
    expect(within(hero as HTMLElement).getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/apps')
  })

  it('has a bar for a phone once the header has gone, with the name and the same Get, outside the header', async () => {
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)), { device: 'phone' })
    const bar = view.container.querySelector('[data-slot="product-bar"]') as HTMLElement

    // The header clips what is in it, and a bar inside would leave with it.
    expect(bar.closest('[data-slot="hero"]')).toBeNull()
    expect(within(bar).getByText('Delta')).toBeInTheDocument()
    expect(within(bar).getByRole('button', { name: 'Get Delta' })).toHaveAttribute('aria-haspopup', 'dialog')
    expect(within(bar).getByRole('link', { name: 'Back' })).toHaveAttribute('href', '/apps')
  })

  it('paints the publisher’s colour on the hero and says Beta for a pre-release build', async () => {
    stubHub({ canonicalApp: async () => ({ ...CANONICAL, listing: DELTA_BETA }) })
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)))
    const hero = view.container.querySelector('[data-slot="hero"]') as HTMLElement

    expect(hero.style.getPropertyValue('--tint')).not.toBe('')
    expect(within(hero).getByText('Beta')).toBeInTheDocument()
  })

  it('carries the sections in §20.9’s order', async () => {
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        screenshots: DELTA.app.screenshots ?? [],
        latest: { ...CANONICAL.latest, version: '1.7.1', notes: 'Nintendo DS support.' }
      })
    })
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)))
    await screen.findByRole('heading', { name: 'More from STiX Apps' })

    const slots = ['hero', 'ribbon', 'screenshots', 'text', 'whats-new', 'available-from', 'info-grid', 'more-from']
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
    expect(screen.getByText('Version 1.7.1')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Version history What’s New' })).toHaveAttribute(
      'href',
      `/apps/${BUNDLE_ID}/versions`
    )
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

describe('the canonical app page’s chrome', () => {})

describe('the canonical app page’s ribbon', () => {
  it("sits 15px under the hero and 16 above the screenshots, which sit 13 under it, with no line beneath, as the App Store's information ribbon does", async () => {
    stubHub({ canonicalApp: async () => ({ ...CANONICAL, screenshots: DELTA.app.screenshots ?? [] }) })
    const view = await renderPage(await AppPage(paramsFor(BUNDLE_ID)))
    await screen.findByRole('heading', { name: 'More from STiX Apps' })
    const ribbon = view.container.querySelector('[data-slot="ribbon"]') as HTMLElement

    expect(ribbon.parentElement).toHaveClass('pt-3.75', 'pb-4', 'gap-4')
    expect(ribbon).not.toHaveClass('border-b', 'pb-6')
    expect(view.container.querySelector('[data-slot="screenshots"]')).toHaveClass('sm:-mt-4.25')
  })

  it('holds the trust badge (§9) and the six facts §19.7 fixes, and nothing else', async () => {
    // Review pass, 2026-09-04: the ribbon also carried one "Installs with" fact per client, which Information
    // already says under Available on, and eight facts read as a table rather than a ribbon.
    const view = await renderPage(await AppPage(paramsFor(DELTA.app.bundleId)))
    const ribbon = view.container.querySelector('[data-slot="ribbon"]') as HTMLElement

    expect([...ribbon.querySelectorAll('dt')].map((term) => term.textContent)).toEqual([
      'Trust',
      'Version',
      'Size',
      'Requires',
      'Updated',
      'Developer',
      'Category'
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
        carriers: [{ ...carrier!, kinds: ['pal'] }]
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
    expect(await linksOf(carriers)).toEqual([
      'feather://install/https://cdn.example/stix.ipa',
      'feather://install/https://cdn.example/other.ipa'
    ])
  })

  it('takes another source’s copy where the recommended one is not for the store', async () => {
    chooseStore('pal')
    const [carrier] = CANONICAL.carriers
    const other = {
      ...carrier!,
      source: { ...carrier!.source, slug: 'other', name: 'Other Apps' },
      canonical: false,
      kinds: ['pal'] as const,
      feedUrl: 'https://other.example/apps.json'
    }
    stubHub({
      canonicalApp: async () => ({
        ...CANONICAL,
        listing: { ...CANONICAL.listing, kinds: ['ipa', 'pal'] },
        carriers: [carrier!, other]
      })
    })

    const view = render(await AppPage(paramsFor(BUNDLE_ID, 'pal')))

    expect(await linksOf(view.container.querySelector('[data-slot="hero"]')!)).toEqual([
      `altstore-pal://source?url=${encodeURIComponent('https://other.example/apps.json')}`
    ])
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
