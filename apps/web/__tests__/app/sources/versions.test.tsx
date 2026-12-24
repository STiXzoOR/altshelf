import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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

const params = (slug = SLUG, bundleId = BUNDLE_ID) => ({
  params: Promise.resolve({ locale: LOCALE, store: 'all', slug, bundleId }),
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
