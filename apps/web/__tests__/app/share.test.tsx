import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import SharePage, { generateMetadata } from '@/app/[locale]/[store]/(hub)/share/page'
import { SHARED_CACHE, SHARED_KEY } from '@/lib/shared'
import { stubCaches } from '../helpers/caches'
import { stubMatchMediaAtWidth } from '../helpers/match-media'
import { render } from '../helpers/render'

const replace = vi.hoisted(() => vi.fn<(path: string) => void>())
vi.mock('@/i18n/navigation', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/i18n/navigation')>()
  return { ...original, useRouter: () => ({ ...original.useRouter(), replace }) }
})

const asked: string[] = []
const server = setupServer(
  http.get('*/api/source-ids', (info) => {
    asked.push(info.request.url)
    return HttpResponse.json({ sources: { 'example.com/apps.json': 'example' } })
  })
)

const props = { params: Promise.resolve({ locale: 'en-GB', store: 'all' }), searchParams: Promise.resolve({}) }

const share = async (fields: Record<string, string>) => {
  const cache = await caches.open(SHARED_CACHE)
  await cache.put(SHARED_KEY, Response.json(fields))
}
const open = async () => render(await SharePage(props))

beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
beforeEach(() => {
  stubMatchMediaAtWidth(390)
  stubCaches()
})
afterEach(() => {
  server.resetHandlers()
  sessionStorage.clear()
  replace.mockReset()
  asked.length = 0
  vi.unstubAllGlobals()
})
afterAll(() => server.close())

describe('/share', () => {
  it('goes to the source with the address that was shared, and tells nobody the address', async () => {
    await share({ text: 'https://example.com/apps.json' })
    await open()

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/sources/example'))
    expect(asked.map((address) => new URL(address).search)).toEqual([''])
  })

  it('goes straight to a page of AltShelf’s own, and asks nothing', async () => {
    await share({ url: 'https://altshelf.app/apps/com.rileytestut.Delta' })
    await open()

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/apps/com.rileytestut.Delta'))
    expect(asked).toEqual([])
  })

  it.each([
    ['https://altshelf.app/de/apps/com.rileytestut.Delta', '/apps/com.rileytestut.Delta'],
    ['https://altshelf.app/de/sources?page=2', '/sources?page=2'],
    ['https://altshelf.app/de', '/'],
    ['https://altshelf.app/en-GB/games', '/games'],
    // Only a whole segment is a language.
    ['https://altshelf.app/design/apps', '/design/apps'],
    ['https://altshelf.app/de//example.com/apps', '/example.com/apps']
  ])('leaves the language of %s to the router, which adds the reader’s own', async (url, path) => {
    await share({ url })
    await open()

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith(path))
  })

  it('does not send a reader round in a circle for its own address, in any language', async () => {
    await share({ url: 'https://altshelf.app/de/share' })
    await open()

    expect(await screen.findByRole('heading', { level: 1, name: 'No link to open' })).toBeInTheDocument()
  })

  it('never leaves the site for an address that only looks like a page of it', async () => {
    await share({ url: 'https://altshelf.app//example.com/apps' })
    await open()

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/example.com/apps'))
  })

  it('offers to submit one it does not have, with the address filled in and nothing sent', async () => {
    await share({ url: 'https://example.com/other.json' })
    await open()

    const main = within(screen.getByRole('main'))
    expect(await main.findByRole('heading', { level: 1, name: 'Not on AltShelf yet' })).toBeInTheDocument()
    expect(main.getByRole('link', { name: 'Submit a source' })).toHaveAttribute('href', '/sources?submit=true')
    expect(sessionStorage.getItem('altshelf-submit-url')).toBe('https://example.com/other.json')
    expect(replace).not.toHaveBeenCalled()
  })

  it('says so when nothing was shared that it can use', async () => {
    await open()

    expect(await screen.findByRole('heading', { level: 1, name: 'No link to open' })).toBeInTheDocument()
    expect(asked).toEqual([])
  })

  it('says so when it could not look, and does not call the source unknown', async () => {
    server.use(http.get('*/api/source-ids', () => new HttpResponse(null, { status: 500 })))
    await share({ url: 'https://example.com/apps.json' })
    await open()

    expect(await screen.findByRole('heading', { level: 1, name: 'Couldn’t check this link' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Submit a source' })).toBeNull()
  })

  it('still has the link after it could not look, so a reload tries again', async () => {
    server.use(http.get('*/api/source-ids', () => HttpResponse.error()))
    await share({ url: 'https://example.com/apps.json' })
    const first = await open()
    await screen.findByRole('heading', { level: 1, name: 'Couldn’t check this link' })
    first.unmount()
    server.resetHandlers()

    await open()

    await waitFor(() => expect(replace).toHaveBeenCalledExactlyOnceWith('/sources/example'))
    await waitFor(async () => expect(await (await caches.open(SHARED_CACHE)).match(SHARED_KEY)).toBeUndefined())
  })

  it('is not for a search engine', async () => {
    expect(await generateMetadata(props)).toMatchObject({ robots: { index: false } })
  })

  it('has no axe violations', async () => {
    const view = await open()
    await screen.findByRole('heading', { level: 1, name: 'No link to open' })
    const results = await axe(view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
