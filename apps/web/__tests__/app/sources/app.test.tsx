import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import type { Label } from '@altshelf/constants/labels'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import AppPage, { generateMetadata } from '@/app/[locale]/[store]/(hub)/sources/[slug]/apps/[bundleId]/page'
import { APP, BUNDLE_ID, expectNotFound, NOTHING, resetCatalog, SLUG, stubCatalog } from '../../helpers/catalog'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'
import { chooseStore, linksOf } from '../../helpers/store'

vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog')
  return { repository: helpers.currentRepository }
})

vi.mock('@/lib/open-link', () => ({ openLink: vi.fn<(href: string) => void>() }))

const LOCALE = 'en-GB'

const params = (slug = SLUG, bundleId = BUNDLE_ID, store = 'all') => ({
  params: Promise.resolve({ locale: LOCALE, store, slug, bundleId }),
  searchParams: Promise.resolve({})
})

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetCatalog()
  chooseStore('all')
})

describe('an app page', () => {
  it('makes the app the page heading', async () => {
    render(await AppPage(params()))
    expect(screen.getByRole('heading', { level: 1, name: /Delta/ })).toBeInTheDocument()
  })

  it("shows the publisher's own description, marked as their words", async () => {
    render(await AppPage(params()))
    expect(screen.getByText(APP.description ?? '')).toBeInTheDocument()
  })

  it('shows the facts a reader checks before installing', async () => {
    // The facts ride twice, as on apps.apple.com: in the ribbon under the hero and again under Information.
    render(await AppPage(params()))
    const information = within(screen.getByRole('region', { name: 'Information' }))

    expect(screen.getByText('1.7.1')).toBeInTheDocument()
    expect(information.getByText('42 MB')).toBeInTheDocument()
    expect(screen.getByText('iOS 15.0')).toBeInTheDocument()
    expect(information.getByText('Requires iOS 15.0 or later.')).toBeInTheDocument()
  })

  it('names the developer, which is who a reader is actually trusting', async () => {
    // The storefront review against the published STiX site found this missing: the reference names the developer
    // under the title and again in the strip, and `ribbon.tsx`'s own doc comment lists it among the strip's terms,
    // but no page ever passed it. A row falls back to it only when an app has no subtitle, and these all do.
    render(await AppPage(params()))
    expect(within(screen.getByRole('region', { name: 'Information' })).getByText('Riley Testut')).toBeInTheDocument()
  })

  it('words the category rather than showing its identifier', async () => {
    // `normalizeCategory` returns the documented slug, and `photo-video` on screen is a slug rather than the App
    // Store's words. Constraint 11 and DESIGN.md's copy rules: nothing technical appears on screen.
    render(await AppPage(params()))
    expect(within(screen.getByRole('region', { name: 'Information' })).getByText('Games')).toBeInTheDocument()
    expect(screen.queryByText('games')).toBeNull()
  })

  it('names what the app may ask for rather than listing keys', async () => {
    render(await AppPage(params()))
    const information = within(screen.getByRole('region', { name: 'Information' }))

    expect(information.getByText('May ask for').nextElementSibling).toHaveTextContent('Camera')
    expect(document.body).not.toHaveTextContent('UsageDescription')
  })

  it('leaves out a permission it has no name for, and names one permission once', async () => {
    stubCatalog({
      app: () =>
        Promise.resolve({
          ...APP,
          privacy: {
            NSLocationWhenInUseUsageDescription: 'For maps.',
            NSLocationAlwaysUsageDescription: 'For maps.',
            NSFallDetectionUsageDescription: 'To help.'
          }
        })
    })
    render(await AppPage(params()))
    const information = within(screen.getByRole('region', { name: 'Information' }))

    expect(information.getByText('May ask for').nextElementSibling?.textContent).toBe('Location')
  })

  it('says of an emulator what the app’s own page says', async () => {
    stubCatalog({ app: () => Promise.resolve({ ...APP, isEmulator: true }) })
    const view = render(await AppPage(params()))

    expect(view.container.querySelector('[data-slot="ribbon"]')).toHaveTextContent('Emulator')
  })

  it('links to the rest of the version history', async () => {
    render(await AppPage(params()))
    expect(screen.getByRole('link', { name: /Version History/ })).toHaveAttribute(
      'href',
      `/sources/${SLUG}/apps/${BUNDLE_ID}/versions`
    )
  })

  it('answers 404 for an app this source does not carry', async () => {
    stubCatalog(NOTHING)
    await expectNotFound(() => AppPage(params(SLUG, 'com.example.absent')))
  })

  it('describes the app for a link preview', async () => {
    const metadata = await generateMetadata(params())
    // The app's own page has its name alone.
    expect(metadata.title).toBe('Delta from STiX Apps')
    expect(metadata.alternates?.canonical).toBe(`/sources/${SLUG}/apps/${BUNDLE_ID}`)
  })
})

/** Milestone 4b (§19.7): the source's app page is the canonical product page, with Get from this source. */
describe("the source's app page as the product page", () => {
  it('opens with the hero as the chrome’s large title, with Get from this source and the link to copy, and no carriers', async () => {
    const view = render(await AppPage(params()), { device: 'phone' })
    const hero = view.container.querySelector<HTMLElement>('[data-slot="hero"]')
    const body = view.container.querySelector<HTMLElement>('[data-slot="app-detail"]')

    expect(hero).not.toBeNull()
    expect(within(hero as HTMLElement).getByRole('heading', { level: 1, name: 'Delta' })).toBeInTheDocument()
    expect(within(hero as HTMLElement).getByRole('button', { name: 'Get Delta' })).toHaveAttribute(
      'aria-haspopup',
      'dialog'
    )
    expect(within(hero as HTMLElement).getByRole('button', { name: 'Copy link' })).toBeInTheDocument()
    expect(within(hero as HTMLElement).getByRole('link', { name: 'Back' })).toHaveAttribute('href', `/sources/${SLUG}`)
    // The hero is the chrome's large title, so the sentinel under it decides when the nav bar takes the name over.
    expect(
      (hero as HTMLElement).compareDocumentPosition(body as HTMLElement) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Available from' })).not.toBeInTheDocument()
  })

  it('hands LiveContainer this source’s own copy of the app', async () => {
    stubCatalog({
      app: () => Promise.resolve({ ...APP, latest: { version: '1.7.1', downloadUrl: 'https://cdn.example/delta.ipa' } })
    })
    chooseStore('livecontainer')
    stubScreen({ width: 390, height: 844 })
    const view = render(await AppPage(params(SLUG, BUNDLE_ID, 'livecontainer')))

    expect(await linksOf(view.container.querySelector('[data-slot="hero"]')!)).toEqual([
      'livecontainer://install?url=https%3A%2F%2Fcdn.example%2Fdelta.ipa'
    ])
  })

  it('offers more from this source, without the app itself', async () => {
    render(await AppPage(params()))
    const more = within(screen.getByRole('region', { name: 'More from STiX Apps' }))

    expect(more.getByRole('link', { name: /Clip/ })).toHaveAttribute(
      'href',
      `/sources/${SLUG}/apps/${encodeURIComponent('com.rileytestut.Clip')}`
    )
    expect(more.queryByRole('link', { name: /Delta/ })).not.toBeInTheDocument()
  })

  it('explains the labels that warn of this source’s copy, and no other label', async () => {
    localStorage.clear()
    const labelled = (labels: readonly Label[]) => ({
      ...APP,
      listing: { ...APP.listing, app: { ...APP.listing.app, labels } }
    })
    stubCatalog({ app: () => Promise.resolve(labelled(['tweaked', 'beta'])) })
    const view = render(await AppPage(params()))
    const line = await screen.findByText('This source’s copy is labelled Tweaked build.')
    expect(line.closest('[data-slot="notice-gate"]')).toHaveAttribute('data-notices', 'tweaked')
    view.unmount()

    stubCatalog({ app: () => Promise.resolve(labelled(['beta'])) })
    render(await AppPage(params()))
    expect(document.querySelector('[data-slot="notice-gate"]')).toBeNull()
  })

  it('ends with the report link', async () => {
    render(await AppPage(params()))

    expect(screen.getByRole('link', { name: 'Report this app' })).toHaveAttribute(
      'href',
      expect.stringContaining('issues')
    )
  })

  it('has no axe violations', async () => {
    const view = render(await AppPage(params()))
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
