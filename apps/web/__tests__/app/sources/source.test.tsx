import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import SourcePage, { generateMetadata } from '@/app/[locale]/(hub)/sources/[slug]/page'
import { expectNotFound, NOTHING, resetCatalog, SLUG, SOURCE, stubCatalog } from '../../helpers/catalog'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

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

describe('the source storefront', () => {
  it('names the source as the page heading', async () => {
    render(await SourcePage(params()))
    expect(screen.getByRole('heading', { level: 1, name: SOURCE.name })).toBeInTheDocument()
  })

  it('shows what a reviewer decided about the publisher', async () => {
    render(await SourcePage(params()))

    // Trust and health are the two things a visitor cannot learn from the feed itself, so they lead.
    expect(screen.getByText('Developer')).toBeInTheDocument()
    expect(screen.getByText('Online')).toBeInTheDocument()
  })

  it('offers the feed address for a client that wants it typed in', async () => {
    render(await SourcePage(params()))
    expect(screen.getByText(SOURCE.feedUrl)).toBeInTheDocument()
  })

  it('shows the apps the source carries', async () => {
    render(await SourcePage(params()))
    expect(screen.getByRole('link', { name: /Delta/ })).toBeInTheDocument()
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
