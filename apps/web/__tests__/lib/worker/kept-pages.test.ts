import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { KeptPages, PAGES_CACHE } from '@/lib/worker/kept-pages'

/**
 * What the pages kept for later do when the reader changes the store, and when a page is no longer whole.
 *
 * The strategy around it is Serwist's, and `pwa.spec.ts` runs both in a browser. This holds the order of events that a
 * browser gives no way to force.
 */
const HTML = '<script src="/_next/static/chunks/a.js?dpl=run-1"></script>'

const page = (): Response => {
  const response = new Response(HTML, { headers: { 'content-type': 'text/html' } })
  Object.defineProperty(response, 'type', { value: 'basic' })
  return response
}

let assets: Set<string>
let dropped: string[]
let gone: string[]
let finishDropping: () => void

beforeEach(() => {
  assets = new Set(['https://altshelf.app/_next/static/chunks/a.js'])
  dropped = []
  gone = []
  vi.stubGlobal('location', new URL('https://altshelf.app/serwist/sw.js'))
  vi.stubGlobal('caches', {
    match: async (key: string) => (assets.has(key) ? new Response('') : undefined),
    open: async () => ({
      delete: async (address: string) => {
        gone.push(address)
        return true
      }
    }),
    delete: (name: string) =>
      new Promise<boolean>((resolve) => {
        finishDropping = () => {
          dropped.push(name)
          resolve(true)
        }
      })
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const kept = () => new KeptPages({ keepAsset: async () => {} })

describe('a new worker', () => {
  it('drops the searches an older one kept, and says which pages are left', async () => {
    const held = ['https://altshelf.app/', 'https://altshelf.app/apps?q=delta', 'https://altshelf.app/apps?sort=name']
    vi.stubGlobal('caches', {
      open: async () => ({
        keys: async () => held.map((url) => new Request(url)),
        delete: async (request: Request) => gone.push(request.url)
      })
    })

    expect(await kept().dropRefused()).toEqual({ dropped: 1, left: [held[0], held[2]] })
    expect(gone).toEqual([held[1]])
  })
})

describe('a store switch', () => {
  it('drops every kept page', async () => {
    const forgetting = kept().forget()
    finishDropping()
    await forgetting

    expect(dropped).toEqual([PAGES_CACHE])
  })

  it('keeps no page that was asked for before it, however late the answer comes', async () => {
    const pages = kept()
    const state = {}
    pages.handlerWillStart({ state })
    const forgetting = pages.forget()
    finishDropping()
    await forgetting

    expect(await pages.cacheWillUpdate({ response: page(), state })).toBeNull()
  })

  it('keeps one asked for after it, once the old ones are gone', async () => {
    const pages = kept()
    const forgetting = pages.forget()
    const state = {}
    pages.handlerWillStart({ state })
    const order: string[] = []
    const keeping = pages.cacheWillUpdate({ response: page(), state }).then((response) => {
      order.push('kept')
      return response
    })
    await Promise.resolve()
    order.push('dropped')
    finishDropping()

    expect(await keeping).toBeInstanceOf(Response)
    expect(order).toEqual(['dropped', 'kept'])
    await forgetting
  })

  it('shows none of the old ones while they go', async () => {
    const pages = kept()
    const state = {}
    pages.handlerWillStart({ state })
    void pages.forget()
    finishDropping()

    expect(await pages.cachedResponseWillBeUsed({ cachedResponse: page(), state })).toBeNull()
  })
})

describe('a page that came for another store than the kept ones', () => {
  it('goes alone, and is not kept if it was still on its way', async () => {
    const pages = kept()
    const state = {}
    pages.handlerWillStart({ state })
    await pages.forget('/apps')

    expect(gone).toEqual(['/apps'])
    expect(dropped).toEqual([])
    expect(await pages.cacheWillUpdate({ response: page(), state })).toBeNull()
  })
})

describe('a kept page', () => {
  it('is shown with everything it needs', async () => {
    const pages = kept()
    const state = {}
    pages.handlerWillStart({ state })
    const shown = await pages.cachedResponseWillBeUsed({ cachedResponse: page(), state })

    expect(await shown?.text()).toBe(HTML)
  })

  it('is not shown without a script it asks for, because it would be a page that does nothing', async () => {
    assets.clear()
    const pages = kept()
    const state = {}
    pages.handlerWillStart({ state })

    expect(await pages.cachedResponseWillBeUsed({ cachedResponse: page(), state })).toBeNull()
    expect(await pages.cachedResponseWillBeUsed({ cachedResponse: undefined, state })).toBeNull()
  })

  it('brings its files with it, and one that cannot be had does not lose the page', async () => {
    const asked: string[] = []
    const pages = new KeptPages({
      keepAsset: async (url) => {
        asked.push(url)
        throw new TypeError('Failed to fetch')
      }
    })

    await expect(pages.cacheDidUpdate({ newResponse: page(), event: new Event('fetch') })).resolves.toBeUndefined()
    expect(asked).toEqual(['/_next/static/chunks/a.js?dpl=run-1'])
  })

  it('is not kept when the answer is an error', async () => {
    const pages = kept()
    const state = {}
    pages.handlerWillStart({ state })

    expect(await pages.cacheWillUpdate({ response: new Response('', { status: 500 }), state })).toBeNull()
  })
})
