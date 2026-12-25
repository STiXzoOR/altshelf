import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import VersionsPage, {
  generateMetadata
} from '@/app/[locale]/[store]/(hub)/sources/[slug]/apps/[bundleId]/versions/page'
import { BUNDLE_ID, expectNotFound, NOTHING, resetCatalog, SLUG, stubCatalog } from '../../helpers/catalog'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog')
  return { repository: helpers.currentRepository }
})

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
})

describe('the version history', () => {
  it('titles the page for the app it is about', async () => {
    render(await VersionsPage(params()))
    expect(screen.getByRole('heading', { level: 1, name: 'Version History' })).toBeInTheDocument()
  })

  it('says whose copy the versions are of, and leads back to it', async () => {
    const view = render(await VersionsPage(params()), { device: 'phone' })
    const title = view.container.querySelector<HTMLElement>('[data-slot="page-title"]')!

    expect(title.querySelector('[data-slot="page-title-eyebrow"]')).toHaveTextContent('STiX Apps')
    expect(within(title).getByRole('link', { name: 'Back' })).toHaveAttribute(
      'href',
      `/sources/${SLUG}/apps/${BUNDLE_ID}`
    )
  })

  it('counts the apps the reader’s store can install, as the source’s other pages do', async () => {
    stubCatalog({ listings: (_slug: string, store: string) => Promise.resolve(store === 'pal' ? [DELTA] : []) })
    render(await VersionsPage(params(SLUG, BUNDLE_ID, 'pal')))

    expect(
      within(screen.getByRole('main').closest('[data-slot="storefront-chrome"]')!).getByText('1 app')
    ).toBeVisible()
  })

  it('lists every version the feed offered, newest first', async () => {
    render(await VersionsPage(params()))
    const headings = screen.getAllByRole('heading', { level: 2 })
    expect(headings.map((heading) => heading.textContent)).toEqual(['1.7.1', '1.7.0', '1.6.2'])
  })

  it('dates each one in words rather than as an instant', async () => {
    render(await VersionsPage(params()))
    expect(screen.getByText('1 September 2026')).toBeInTheDocument()
  })

  it('answers 404 when the app has no versions to show', async () => {
    stubCatalog(NOTHING)
    await expectNotFound(() => VersionsPage(params()))
  })

  it('describes itself for a link preview', async () => {
    const metadata = await generateMetadata(params())
    expect(metadata.alternates?.canonical).toBe(`/sources/${SLUG}/apps/${BUNDLE_ID}/versions`)
  })
})

describe('the source’s version history under the App Store layout', () => {
  it('shows the app as a lockup under the title, linking back to its page', async () => {
    render(await VersionsPage(params()))

    expect(screen.getByRole('link', { name: /Delta/ })).toHaveAttribute(
      'href',
      `/sources/${SLUG}/apps/${encodeURIComponent(BUNDLE_ID)}`
    )
  })
})
