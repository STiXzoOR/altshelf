import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { KeptPages, PAGES_CACHE } from '@/lib/worker/kept-pages'

/**
 * What the pages kept for later do when the reader changes the store, and when a page is no longer whole.
 *
 * The strategy around it is Serwist's, and `pwa.spec.ts` runs both in a browser. This holds the order of events that a
 * browser gives no way to force.
 */
const HTML = '<html data-dpl-id="run-1"><script src="/_next/static/chunks/a.js?dpl=run-1"></script>'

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

const HERE = 'https://altshelf.app/apps'
const answered = (response: Response, state: object) => ({
  response,
  state,
  request: new Request(HERE),
  event: new Event('fetch')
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
    await pages.handlerWillStart({ state })
    const forgetting = pages.forget()
    finishDropping()
    await forgetting

    expect(await pages.cacheWillUpdate(answered(page(), state))).toBeNull()
  })

  it('keeps one asked for after it, once the old ones are gone', async () => {
    const pages = kept()
    const forgetting = pages.forget()
    const state = {}
    await pages.handlerWillStart({ state })
    const order: string[] = []
    const keeping = pages.cacheWillUpdate(answered(page(), state)).then((response) => {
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
    await pages.handlerWillStart({ state })
    void pages.forget()
    finishDropping()

    expect(await pages.cachedResponseWillBeUsed({ cachedResponse: page(), state })).toBeNull()
  })
})

describe('a page that came for another store than the kept ones', () => {
  it('goes alone, and is not kept if it was still on its way', async () => {
    const pages = kept()
    const state = {}
    await pages.handlerWillStart({ state })
    await pages.forget('/apps')

    expect(gone).toEqual(['/apps'])
    expect(dropped).toEqual([])
    expect(await pages.cacheWillUpdate(answered(page(), state))).toBeNull()
  })
})

describe('a kept page', () => {
  it('is shown with everything it needs', async () => {
    const pages = kept()
    const state = {}
    await pages.handlerWillStart({ state })
    const shown = await pages.cachedResponseWillBeUsed({ cachedResponse: page(), state })

    expect(await shown?.text()).toBe(HTML)
  })

  it('is not shown without a script it asks for, because it would be a page that does nothing', async () => {
    assets.clear()
    const pages = kept()
    const state = {}
    await pages.handlerWillStart({ state })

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

    const state = {}
    await pages.handlerWillStart({ state })

    expect(await pages.cacheWillUpdate(answered(page(), state))).toBeInstanceOf(Response)
    expect(asked).toEqual(['/_next/static/chunks/a.js?dpl=run-1'])
  })

  it('is not kept when the answer is an error', async () => {
    const pages = kept()
    const state = {}
    await pages.handlerWillStart({ state })

    expect(await pages.cacheWillUpdate(answered(new Response('', { status: 500 }), state))).toBeNull()
  })
})

describe('a newer copy of a kept page', () => {
  const NEWER = HTML.replaceAll('run-1', 'run-2').replace('a.js', 'b.js')
  const newer = () => {
    const response = new Response(NEWER, { headers: { 'content-type': 'text/html' } })
    Object.defineProperty(response, 'type', { value: 'basic' })
    return response
  }
  const keepOld = () => {
    const stub = globalThis.caches as unknown as { match: (key: string) => Promise<Response | undefined> }
    const files = stub.match
    stub.match = async (key) => (key === HERE ? page() : files(key))
  }

  it('is written once its files are there', async () => {
    keepOld()
    const pages = new KeptPages({
      keepAsset: async () => {
        assets.add('https://altshelf.app/_next/static/chunks/b.js')
      }
    })
    const state = {}
    await pages.handlerWillStart({ state })

    expect(await pages.cacheWillUpdate(answered(newer(), state))).toBeInstanceOf(Response)
  })

  it('does not take the place of one that is whole while a file of its own is missing', async () => {
    keepOld()
    const pages = kept()
    const state = {}
    await pages.handlerWillStart({ state })

    expect(await pages.cacheWillUpdate(answered(newer(), state))).toBeNull()
  })

  it('is not kept where the store changed while its files came', async () => {
    const pages: KeptPages = new KeptPages({
      keepAsset: async () => {
        void pages.forget()
        finishDropping()
      }
    })
    const state = {}
    await pages.handlerWillStart({ state })

    expect(await pages.cacheWillUpdate(answered(page(), state))).toBeNull()
  })
})

describe('a kept page that was shown', () => {
  /** One navigation: the kept copy is found, and the reader is given it or the network's answer. */
  async function navigate(pages: KeptPages, resultingClientId: string, given: 'kept' | 'network'): Promise<void> {
    const state = {}
    const event = Object.assign(new Event('fetch'), { resultingClientId })
    await pages.handlerWillStart({ state })
    const kept = await pages.cachedResponseWillBeUsed({ cachedResponse: page(), state })
    const response = given === 'kept' && kept !== null ? kept : page()
    expect(await pages.handlerWillRespond({ event, response, state })).toBe(response)
  }

  it('is known to the tab it was shown in, once, though another has the same address', async () => {
    const pages = kept()
    await navigate(pages, 'one', 'kept')
    await navigate(pages, 'two', 'kept')

    expect(pages.shownIn('three')).toBeUndefined()
    expect(pages.shownIn('one')).toBe('run-1')
    expect(pages.shownIn('one')).toBeUndefined()
    expect(pages.shownIn('two')).toBe('run-1')
  })

  it('is not one that was found while the network answered after all', async () => {
    const pages = kept()
    await navigate(pages, 'one', 'network')

    expect(pages.shownIn('one')).toBeUndefined()
  })

  it('is not one that was only asked for by a page', async () => {
    const pages = kept()
    await navigate(pages, '', 'kept')

    expect(pages.shownIn('')).toBeUndefined()
  })
})

describe('a kept page from another deployment', () => {
  const keep = (html: string | undefined) => {
    const stub = globalThis.caches as unknown as { match: (key: string) => Promise<Response | undefined> }
    const files = stub.match
    stub.match = async (key) => (key === HERE ? (html === undefined ? html : new Response(html)) : files(key))
  }

  it.each([
    ['another', HTML.replaceAll('run-1', 'run-2'), true],
    ['the same', HTML, false],
    ['none, as nothing is kept', undefined, false],
    ['another, but its scripts are not there', '<html data-dpl-id="run-2"><script src="/_next/static/b.js">', false]
  ])('is newer where it is of %s', async (_, html, isNewer) => {
    keep(html)

    expect((await kept().newerThan(HERE, 'run-1')) !== undefined).toBe(isNewer)
  })
})
