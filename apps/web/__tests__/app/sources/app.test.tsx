import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AppPage, { generateMetadata } from '@/app/[locale]/(hub)/sources/[slug]/apps/[bundleId]/page'
import { APP, BUNDLE_ID, expectNotFound, NOTHING, resetCatalog, SLUG, stubCatalog } from '../../helpers/catalog'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog')
  return { repository: helpers.currentRepository }
})

const LOCALE = 'en-GB'

const params = (slug = SLUG, bundleId = BUNDLE_ID) => ({
  params: Promise.resolve({ locale: LOCALE, slug, bundleId }),
  searchParams: Promise.resolve({})
})

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetCatalog()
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

  it('explains what the app asked for rather than listing keys', async () => {
    render(await AppPage(params()))
    expect(screen.getByRole('heading', { name: 'Privacy and permissions' })).toBeInTheDocument()
  })

  it('links to the rest of the version history', async () => {
    render(await AppPage(params()))
    expect(screen.getByRole('link', { name: /Version history/ })).toHaveAttribute(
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
    expect(metadata.title).toBe('Delta')
    expect(metadata.alternates?.canonical).toBe(`/sources/${SLUG}/apps/${BUNDLE_ID}`)
  })
})
