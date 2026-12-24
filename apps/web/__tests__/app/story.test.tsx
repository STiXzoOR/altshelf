import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import Story, { generateMetadata } from '@/app/[locale]/[store]/(hub)/news/[slug]/[id]/page'
import type { HubRepository, HubStory } from '@/data/hub-types'
import { tintPair } from '@/lib/tint'
import { expectNotFound } from '../helpers/catalog'
import { NEWS, OTHER_NEWS, resetHub, storyFrom, stubHub } from '../helpers/hub.ts'
import { stubMatchMediaAtWidth } from '../helpers/match-media'
import { render, renderPage } from '../helpers/render'

vi.mock('@/data/hub', async () => {
  const helpers = await import('../helpers/hub.ts')
  return { hub: helpers.currentHub }
})

const PICTURE = 'https://raw.githubusercontent.com/example/altsource/main/news-delta.png'
const ITEM = storyFrom({ ...NEWS[0]!, imageUrl: PICTURE, url: 'https://example.invalid/news/delta' })

const at = (slug = 'stix', id = 'delta-1-7', store = 'all') => ({
  params: Promise.resolve({ locale: 'en-GB', store, slug, id }),
  searchParams: Promise.resolve({})
})

const show = async (item: HubStory) => {
  stubHub({ story: () => Promise.resolve(item) })
  return renderPage(await Story(at()))
}

beforeEach(() => {
  stubMatchMediaAtWidth(1280)
})

afterEach(() => {
  resetHub()
})

describe('one item of the news', () => {
  it('is the day, the title, who published it and its words', async () => {
    await show(ITEM)

    expect(screen.getByRole('heading', { level: 1, name: 'Delta 1.7 adds Nintendo DS' })).toBeInTheDocument()
    expect(screen.getByText('2 September 2026')).toBeInTheDocument()
    expect(screen.getByText('Two screens, one app.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'STiX Apps' })).toHaveAttribute('href', '/sources/stix')
  })

  it('calls an item pinned by when the catalogue was indexed, not by when the page is rendered', async () => {
    await show({ ...ITEM, date: '2026-09-04T00:00:00.000Z' })

    expect(screen.getByText('Pinned')).toBeInTheDocument()
    expect(screen.queryByText('4 September 2026')).toBeNull()
  })

  it('leads back to the news', async () => {
    const view = await show(ITEM)

    const back = view.container.querySelector('[data-slot="back-link"]')
    expect(back).toHaveAttribute('href', '/news')

    // It says News, so it goes there, whatever page the reader came from.
    vi.stubGlobal('navigation', { canGoBack: true })
    const goBack = vi.spyOn(globalThis.history, 'back').mockImplementation(() => undefined)
    await userEvent.click(back!)
    expect(goBack).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('shows the whole picture in room it has from the start, so the words never move, and none where there is none', async () => {
    const view = await show(ITEM)
    const frame = view.container.querySelector('[data-slot="story-picture"]')
    expect(frame).toHaveClass('aspect-square', 'max-h-140', 'bg-tint')
    expect(frame?.querySelector('[data-slot="story-image"]')).toHaveClass('object-contain')

    const { imageUrl: _image, ...bare } = ITEM
    const without = await show(bare)
    expect(without.container.querySelector('[data-slot="story-image"]')).toBeNull()
  })

  it('covers a mature picture until the reader asks, and no other', async () => {
    const calm = await show(ITEM)
    expect(calm.container.querySelector('[data-slot="sensitive"] [data-slot="story-image"]')).toBeNull()

    const mature = await show({ ...ITEM, sensitive: true })
    expect(mature.container.querySelector('[data-slot="sensitive"] [data-slot="story-image"]')).not.toBeNull()
  })

  it('leads on to what the publisher linked, when that is a page', async () => {
    await show(ITEM)
    const link = screen.getByRole('link', { name: 'Read more from STiX Apps' })
    expect(link).toHaveAttribute('href', 'https://example.invalid/news/delta')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it.each(['altstore://source?url=x', 'javascript:alert(1)', 'not an address'])('leads nowhere for %s', async (url) => {
    await show({ ...ITEM, url })

    expect(screen.queryByRole('link', { name: /^Read more/ })).toBeNull()
  })

  it('has the app it is about, with its Get, and no heading where it names none', async () => {
    await show(ITEM)
    const about = screen.getByRole('region', { name: 'In this story' })
    expect(within(about).getByRole('link', { name: /Delta/ })).toHaveAttribute('href', '/apps/com.rileytestut.Delta')
    expect(within(about).getByRole('button', { name: /^Get/ })).toBeInTheDocument()
  })

  it('has no such heading for an item that names no app', async () => {
    await show(storyFrom(OTHER_NEWS))

    expect(screen.queryByRole('region', { name: 'In this story' })).toBeNull()
  })

  it('offers four more, and never itself', async () => {
    const others = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ ...OTHER_NEWS, id, title: `Item ${id}` }))
    stubHub({ story: () => Promise.resolve(ITEM), news: () => Promise.resolve([ITEM, ...others]) })
    await renderPage(await Story(at()))
    const more = screen.getByRole('region', { name: 'More news' })
    const links = within(within(more).getByRole('list')).getAllByRole('link')

    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/news/fringe/a',
      '/news/fringe/b',
      '/news/fringe/c',
      '/news/fringe/d'
    ])
  })

  it('does not offer the same story from the source it was copied from', async () => {
    const original = { ...ITEM, id: 'original', sourceSlug: 'fringe', sourceName: 'Fringe Repo' }
    stubHub({ story: () => Promise.resolve(ITEM), news: () => Promise.resolve([original, OTHER_NEWS]) })
    await renderPage(await Story(at()))
    const more = within(screen.getByRole('region', { name: 'More news' })).getByRole('list')

    expect(within(more).getAllByRole('link')).toHaveLength(1)
    expect(within(more).queryByText(ITEM.title)).toBeNull()
  })

  it('lays the publisher’s words out in their own direction', async () => {
    const view = await show(ITEM)

    expect(screen.getByRole('heading', { level: 1 })).toHaveAttribute('dir', 'auto')
    expect(view.container.querySelector('[data-slot="story-words"]')).toHaveAttribute('dir', 'auto')
  })

  it('shows a mature source by its initial, never by its icon', async () => {
    const icon = (view: Awaited<ReturnType<typeof show>>) =>
      view.container.querySelector('main [data-slot="source-icon"] img')
    expect(icon(await show(ITEM))).not.toBeNull()

    expect(icon(await show({ ...ITEM, source: { ...ITEM.source, flags: ['nsfw'], sensitive: true } }))).toBeNull()
  })

  it('has the address of the source it is credited to, wherever it is read', async () => {
    stubHub({ story: () => Promise.resolve({ ...ITEM, original: { slug: 'fringe', id: 'first/one' } }) })

    expect((await generateMetadata(at())).alternates?.canonical).toBe('/news/fringe/first%2Fone')
  })

  it('leaves a mature picture out of those rows, which have no room to ask', async () => {
    const mature = { ...OTHER_NEWS, id: 'm', imageUrl: PICTURE, sensitive: true as const }
    const calm = { ...OTHER_NEWS, id: 'c', imageUrl: PICTURE }
    stubHub({ story: () => Promise.resolve(ITEM), news: () => Promise.resolve([mature, calm]) })
    await renderPage(await Story(at()))
    const rows = within(screen.getByRole('region', { name: 'More news' })).getAllByRole('listitem')

    const tiles = rows.map((row) => row.querySelector('[data-slot="story-row-tile"]'))
    expect(tiles.map((tile) => tile?.querySelectorAll('[data-slot="story-row-image"]').length)).toEqual([0, 1])
    expect(tiles[0]?.querySelector('[data-slot="source-icon"]')).not.toBeNull()
  })

  it('gives a row without a picture the tile its card has: the icon on the story’s colour', async () => {
    const { imageUrl: _image, ...bare } = NEWS[0]!
    const app = { ...bare, id: 'app', title: 'With an app', tint: 'oklch(0.5 0.2 20)', listing: DELTA }
    const { listing: _listing, ...appless } = { ...app, id: 'source', title: 'Without one' }
    stubHub({ story: () => Promise.resolve(ITEM), news: () => Promise.resolve([app, appless]) })
    await renderPage(await Story(at()))
    const rows = within(screen.getByRole('region', { name: 'More news' })).getAllByRole('listitem')
    const tiles = rows.map((row) => row.querySelector<HTMLElement>('[data-slot="story-row-tile"]'))

    expect(tiles.map((tile) => tile?.querySelector('[data-slot$="-icon"]')?.getAttribute('data-slot'))).toEqual([
      'app-icon',
      'source-icon'
    ])
    expect(tiles.every((tile) => tile?.classList.contains('bg-tint'))).toBe(true)
    // The line is the list's and in its colour: on the link it was the words' black, bent at the link's corners.
    expect(rows.every((row) => row.classList.contains('border-border'))).toBe(true)
    expect(within(rows[0]!).getByRole('link').className).not.toContain('border-b')
    expect(tiles[0]?.getAttribute('style')).toContain(tintPair('oklch(0.5 0.2 20)')?.tint)
  })

  it('reads the item the address names, under the path’s store', async () => {
    const story = vi.fn<HubRepository['story']>(() => Promise.resolve(ITEM))
    stubHub({ story })

    await renderPage(await Story(at('stix', 'v1%2F2', 'sidestore')))

    expect(story).toHaveBeenCalledWith('stix', 'v1/2', 'sidestore')
  })

  it('answers 404 for an item nobody published', async () => {
    stubHub({ story: () => Promise.resolve(null) })

    await expectNotFound(() => Story(at('stix', 'nothing')))
    expect(await generateMetadata(at('stix', 'nothing'))).toEqual({})
  })

  it('is an article of its day, and only a day it has', async () => {
    const dated = (await generateMetadata(at())).openGraph
    expect(dated).toMatchObject({ type: 'article', publishedTime: ITEM.date })

    const { date: _date, ...undated } = ITEM
    stubHub({ story: () => Promise.resolve(undated) })
    expect((await generateMetadata(at())).openGraph).toMatchObject({ type: 'article' })
    expect((await generateMetadata(at())).openGraph).not.toHaveProperty('publishedTime')
  })

  it('gives no day that is still to come, which a pinned story has', async () => {
    stubHub({ story: () => Promise.resolve({ ...ITEM, date: '2050-01-01T00:00:00.000Z' }) })

    expect((await generateMetadata(at())).openGraph).toMatchObject({ type: 'article' })
    expect((await generateMetadata(at())).openGraph).not.toHaveProperty('publishedTime')
  })

  it('leads down to the one address of a story that several carry', async () => {
    const view = await show({ ...ITEM, original: { slug: 'fringe', id: 'first' } })
    const data = view.container.querySelector('script[type="application/ld+json"]')?.textContent

    expect(data).toContain('/news/fringe/first')
    expect(data).not.toContain('/news/stix/')
  })

  it('describes itself for a link preview, at an address that can be read back', async () => {
    stubHub({ story: () => Promise.resolve(storyFrom({ ...ITEM, id: 'v1/2 beta' })) })
    const metadata = await generateMetadata(at('stix', 'v1%2F2%20beta'))

    expect(metadata.title).toBe('Delta 1.7 adds Nintendo DS')
    expect(metadata.description).toBe('Two screens, one app.')
    expect(metadata.alternates?.canonical).toBe('/news/stix/v1%2F2%20beta')
  })

  it('has no axe violations', async () => {
    stubHub({ story: () => Promise.resolve({ ...ITEM, sensitive: true }), news: () => Promise.resolve([OTHER_NEWS]) })
    const view = render(await Story(at()))

    expect((await axe(view.container)).violations.map((violation) => violation.id)).toEqual([])
  })
})
