import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import NewsPage, { generateMetadata } from '@/app/[locale]/(hub)/sources/[slug]/news/page'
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

describe("a source's news", () => {
  it('titles the page for what it lists', async () => {
    render(await NewsPage(params()))
    expect(screen.getByRole('heading', { level: 1, name: 'News' })).toBeInTheDocument()
  })

  it('shows every item the feed carried', async () => {
    render(await NewsPage(params()))
    expect(screen.getByText('Delta 1.7 brings Nintendo DS support')).toBeInTheDocument()
    expect(screen.getByText('AltStore PAL is open in France')).toBeInTheDocument()
  })

  it('dates each item in words, because the page is where the locale is', async () => {
    render(await NewsPage(params()))
    expect(screen.getByText('2 September 2026')).toBeInTheDocument()
  })

  it('says so rather than rendering an empty page when a source publishes no news', async () => {
    stubCatalog({ news: () => Promise.resolve([]) })
    render(await NewsPage(params()))

    expect(screen.getByText('No news yet')).toBeInTheDocument()
  })

  it('answers 404 for a slug nobody has', async () => {
    stubCatalog(NOTHING)
    await expectNotFound(() => NewsPage(params('nobody')))
  })

  it('describes itself for a link preview', async () => {
    const metadata = await generateMetadata(params())
    expect(metadata.alternates?.canonical).toBe(`/sources/${SLUG}/news`)
  })
})
