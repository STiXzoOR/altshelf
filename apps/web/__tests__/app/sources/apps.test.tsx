import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import AppsPage, { generateMetadata } from '@/app/[locale]/(hub)/sources/[slug]/apps/page'
import { expectNotFound, NOTHING, resetCatalog, SLUG, stubCatalog } from '../../helpers/catalog'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

vi.mock('@/data/repository', async () => {
  const helpers = await import('../../helpers/catalog')
  return { repository: helpers.currentRepository }
})

const LOCALE = 'en-GB'

const params = (slug = SLUG) => ({
  params: Promise.resolve({ locale: LOCALE, slug }),
  searchParams: Promise.resolve({})
})

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetCatalog()
})

describe("a source's apps", () => {
  it('titles the page for what it lists', async () => {
    render(await AppsPage(params()))
    expect(screen.getByRole('heading', { level: 1, name: 'Apps' })).toBeInTheDocument()
  })

  it('lists every app the source carries', async () => {
    render(await AppsPage(params()))

    // Named rather than counted across the page: the tab bar and the sidebar are lists too.
    const list = within(screen.getByRole('list', { name: 'Apps' }))
    expect(list.getAllByRole('listitem')).toHaveLength(3)
  })

  it('links each row to the app rather than to the download', async () => {
    render(await AppsPage(params()))
    expect(screen.getByRole('link', { name: /Delta/ })).toHaveAttribute(
      'href',
      `/sources/${SLUG}/apps/com.rileytestut.Delta`
    )
  })

  it('answers 404 for a slug nobody has', async () => {
    stubCatalog(NOTHING)
    await expectNotFound(() => AppsPage(params('nobody')))
  })

  it('says what it lists and whose it is', async () => {
    const metadata = await generateMetadata(params())
    expect(metadata.title).toBe('Apps')
    expect(metadata.alternates?.canonical).toBe(`/sources/${SLUG}/apps`)
  })
})
