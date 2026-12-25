import * as React from 'react'
import {
  PathnameContext,
  PathParamsContext,
  SearchParamsContext
} from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render } from '../../helpers/render'

const KEY = 'altshelf-store'
const refresh = vi.fn()
const replace = vi.fn()

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  useRouter: () => ({ refresh, replace })
}))

const controller = { postMessage: vi.fn() }
const active = { postMessage: vi.fn() }

const withWorker = (container: object) => {
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: container })
}

const told = (worker: typeof controller) => worker.postMessage.mock.calls.map((call) => call[0])

const keep = (path: string) => ({
  type: 'CACHE_URLS',
  payload: { urlsToCache: [[path, { cache: 'no-cache' }]] }
})

const FORGET = { type: 'FORGET_PAGES' }

/** One visit: the module anew, as a document that was just opened has it, and the router around it. */
async function openAt(address: string, store = 'all', isOfflinePage = false) {
  vi.resetModules()
  const keptPages = await import('@/modules/shell/kept-pages')
  let go: (address: string, store?: string) => void = () => {}

  function Site() {
    const [place, setPlace] = React.useState({ address, store, isFirst: true })
    go = (to, of) => {
      window.history.replaceState(null, '', to)
      setPlace((now) => ({ address: to, store: of ?? now.store, isFirst: false }))
    }
    const url = new URL(place.address, window.location.origin)

    return (
      <PathParamsContext.Provider value={{ locale: 'en-GB', store: place.store }}>
        <PathnameContext.Provider value={url.pathname}>
          <SearchParamsContext.Provider value={url.searchParams}>
            {/* The chrome belongs to its page, so each page mounts its own. */}
            <keptPages.KeepPage
              key={url.pathname}
              isOfflinePage={isOfflinePage && place.address === address && place.isFirst}
            />
          </SearchParamsContext.Provider>
        </PathnameContext.Provider>
      </PathParamsContext.Provider>
    )
  }

  window.history.replaceState(null, '', address)
  render(<Site />)
  await act(async () => {})

  return {
    forgetPages: keptPages.forgetPages,
    go: async (to: string, of?: string) => {
      await act(async () => go(to, of))
    }
  }
}

beforeEach(() => {
  withWorker({ controller, ready: Promise.resolve({ active }) })
})

afterEach(() => {
  controller.postMessage.mockClear()
  active.postMessage.mockClear()
  refresh.mockClear()
  replace.mockClear()
  window.history.replaceState(null, '', '/')
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'serviceWorker')
  document.cookie = `${KEY}=; path=/; max-age=0`
  document.cookie = 'NEXT_LOCALE=; path=/; max-age=0'
  localStorage.clear()
  sessionStorage.clear()
})

interface FormProps {
  isTyping: boolean
}

describe('the page a reader is on', () => {
  it('is kept when it was opened before there was a worker to keep it', async () => {
    withWorker({ controller: null, ready: Promise.resolve({ active }) })
    await openAt('/apps?q=delta')

    expect(told(active)).toEqual([keep('/apps?q=delta')])
  })

  it('is not asked for again when the worker brought it', async () => {
    await openAt('/')

    expect(told(controller)).toEqual([])
  })

  it('is kept as a document after a navigation inside the site, and asked for once however often it is seen', async () => {
    const site = await openAt('/')
    for (const address of ['/apps/a', '/', '/apps/b', '/', '/apps/a']) {
      await site.go(address)
    }

    expect(told(controller)).toEqual([keep('/apps/a'), keep('/apps/b')])
  })

  it('is kept for each page of a list, and not for each letter of a search', async () => {
    const site = await openAt('/sources/stix/apps')
    for (const address of ['?page=2', '?page=3', '?page=2', '?q=d', '?q=de', '?q=de&page=2', '?q=del']) {
      await site.go(`/sources/stix/apps${address}`)
    }

    expect(told(controller)).toEqual(
      ['?page=2', '?page=3', '?q=de&page=2'].map((query) => keep(`/sources/stix/apps${query}`))
    )
  })

  it('is asked for again after a store switch, because it is another page', async () => {
    const site = await openAt('/')
    site.forgetPages()
    await site.go('/', 'pal')

    expect(told(controller)).toEqual([FORGET, keep('/')])
  })

  it('is asked for again when another tab has switched the store and back', async () => {
    const site = await openAt('/')
    await site.go('/apps/a')
    window.dispatchEvent(new StorageEvent('storage', { key: KEY }))
    await site.go('/')

    expect(told(controller)).toEqual([keep('/apps/a'), keep('/')])
  })

  it('is brought again in the store another tab has chosen, and what shows the store is told', async () => {
    await openAt('/apps/a')
    const memory = await import('@/modules/shell/store-memory')
    const told = vi.fn()
    memory.subscribeToStore(told)
    document.cookie = `${KEY}=classic; path=/`
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: 'classic' })))

    expect(told).toHaveBeenCalledOnce()
    expect(refresh).toHaveBeenCalledOnce()
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: 'altshelf-other' })))
    expect(refresh).toHaveBeenCalledOnce()
  })

  it('stays as it is where it stands in for another, whatever another tab chooses', async () => {
    await openAt('/apps/a', 'all', true)
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: 'classic' })))
    expect(refresh).not.toHaveBeenCalled()
  })

  it('is not brought again without a network when another tab chooses', async () => {
    await openAt('/apps/a')
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: 'classic' })))
    expect(refresh).not.toHaveBeenCalled()
  })

  it('is left as it is while a form is filled in, and brought again once the form has gone', async () => {
    await openAt('/submit')
    const memory = await import('@/modules/shell/store-memory')
    const typing = await import('@/modules/shell/typing')
    const told = vi.fn()
    memory.subscribeToStore(told)
    const Form = (props: FormProps) => {
      typing.useTyping(props.isTyping)
      return null
    }
    const form = render(<Form isTyping />)
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: 'classic' })))
    expect(told).toHaveBeenCalledOnce()
    // Emptied to be written anew: somebody is still at it.
    form.rerender(<Form isTyping={false} />)
    expect(refresh).not.toHaveBeenCalled()

    form.unmount()
    expect(refresh).toHaveBeenCalledOnce()
  })

  it('is brought again under a form that nobody has touched', async () => {
    await openAt('/submit')
    const typing = await import('@/modules/shell/typing')
    const Form = () => {
      typing.useTyping(false)
      return null
    }
    const form = render(<Form />)
    act(() => void window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: 'classic' })))
    expect(refresh).toHaveBeenCalledOnce()
    form.unmount()
    expect(refresh).toHaveBeenCalledOnce()
  })

  it('is not asked for without a network', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    withWorker({ controller: null, ready: Promise.resolve({ active }) })
    await openAt('/')

    expect(told(active)).toEqual([])
  })

  it('needs no worker', async () => {
    Reflect.deleteProperty(navigator, 'serviceWorker')
    const site = await openAt('/')

    expect(() => site.forgetPages()).not.toThrow()
  })
})

describe('a store switch', () => {
  it('tells the worker at once, so it knows before the new page is asked for', async () => {
    const site = await openAt('/')
    site.forgetPages()

    expect(told(controller)).toEqual([FORGET])
  })

  it('tells the worker of a page that it does not serve, too', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    withWorker({ controller: null, ready: Promise.resolve({ active }) })
    const site = await openAt('/')
    site.forgetPages()
    await act(async () => {})

    expect(told(active)).toEqual([FORGET])
  })
})

describe('a visit that finds another store than the last one', () => {
  it('drops the kept pages, and keeps this one, though the worker brought it', async () => {
    document.cookie = `${KEY}=classic; path=/`
    localStorage.setItem(KEY, 'pal')
    await openAt('/', 'classic')

    expect(told(controller)).toEqual([FORGET, keep('/')])
    expect(refresh).not.toHaveBeenCalled()
  })

  it('brings the store back when its cookie is gone: this page alone goes, and is asked for again, once', async () => {
    localStorage.setItem(KEY, 'pal')
    const site = await openAt('/')

    expect(document.cookie).toContain(`${KEY}=pal`)
    expect(told(controller)).toEqual([{ type: 'FORGET_PAGES', page: '/' }])
    expect(refresh).toHaveBeenCalledOnce()

    await site.go('/', 'pal')
    await site.go('/apps/a')
    expect(told(controller).slice(1)).toEqual([keep('/'), keep('/apps/a')])
    expect(refresh).toHaveBeenCalledOnce()
  })

  it('has nothing to ask for when the page is already that store’s, as a kept one is', async () => {
    localStorage.setItem(KEY, 'pal')
    await openAt('/', 'pal')

    expect(document.cookie).toContain(`${KEY}=pal`)
    expect(refresh).not.toHaveBeenCalled()
    expect(told(controller)).toEqual([])
  })

  it('asks again for a page of another store when another tab has already brought the store back', async () => {
    // The cookie and the record agree by now. The page was asked for before they did.
    document.cookie = `${KEY}=pal; path=/`
    localStorage.setItem(KEY, 'pal')
    const site = await openAt('/')

    expect(told(controller)).toEqual([{ type: 'FORGET_PAGES', page: '/' }])
    expect(refresh).toHaveBeenCalledOnce()

    await site.go('/', 'pal')
    expect(told(controller).slice(1)).toEqual([keep('/')])
    expect(refresh).toHaveBeenCalledOnce()
  })

  it('asks again once, though the same page comes back as a new document', async () => {
    document.cookie = `${KEY}=pal; path=/`
    localStorage.setItem(KEY, 'pal')
    await openAt('/')
    await openAt('/')

    expect(refresh).toHaveBeenCalledOnce()
  })

  it('may ask again another time, once a page of the right store has been there', async () => {
    document.cookie = `${KEY}=pal; path=/`
    localStorage.setItem(KEY, 'pal')
    const site = await openAt('/')
    // The refresh brings it into the same document.
    await site.go('/', 'pal')
    await openAt('/')

    expect(refresh).toHaveBeenCalledTimes(2)
  })

  it('does not ask where it could not tell that it had', async () => {
    document.cookie = `${KEY}=pal; path=/`
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('refused', 'SecurityError')
    })
    await openAt('/')

    expect(refresh).not.toHaveBeenCalled()
  })

  it('asks for nothing without a network', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    localStorage.setItem(KEY, 'pal')
    await openAt('/')

    expect(refresh).not.toHaveBeenCalled()
  })

  it('does not go round and round when cookies are refused', async () => {
    localStorage.setItem(KEY, 'pal')
    vi.spyOn(document, 'cookie', 'set').mockImplementation(() => {})
    await openAt('/')
    await openAt('/')

    expect(refresh).not.toHaveBeenCalled()
    expect(told(controller).filter((message) => message.type === 'FORGET_PAGES')).toEqual([FORGET])
  })
})

/** It is every store's, whoever reads it, and it stands at another page's address. */
describe('the offline page', () => {
  it('is not asked for again as another store’s: without an answer it would come back, and ask again', async () => {
    document.cookie = `${KEY}=pal; path=/`
    localStorage.setItem(KEY, 'pal')
    await openAt('/apps/a', 'all', true)

    expect(refresh).not.toHaveBeenCalled()
    expect(told(controller)).toEqual([])
  })

  it('does not count as the page it stands in for, which is kept once it is really there', async () => {
    const site = await openAt('/apps/a', 'all', true)
    await site.go('/')
    await site.go('/apps/a')

    expect(told(controller)).toEqual([keep('/'), keep('/apps/a')])
  })

  it('still has the pages of another store dropped', async () => {
    document.cookie = `${KEY}=classic; path=/`
    localStorage.setItem(KEY, 'pal')
    await openAt('/apps/a', 'all', true)

    expect(told(controller)).toEqual([FORGET])
  })
})

describe('a reader whose choice of a language outlived its cookie', () => {
  beforeEach(() => localStorage.setItem('altshelf-language', 'el'))

  it('has the page in it, with what they asked of it, where the site had gone by their browser', async () => {
    await openAt('/sources?trust=official#list')

    expect(replace).toHaveBeenCalledExactlyOnceWith('/sources?trust=official#list', { locale: 'el' })
    expect(document.cookie).toContain('NEXT_LOCALE=el')
  })

  it('stays on a page whose address says another language: somebody sent them that link', async () => {
    await openAt('/de/sources')

    expect(replace).not.toHaveBeenCalled()
    expect(document.cookie).toContain('NEXT_LOCALE=el')
  })

  it('stays where the cookie is still there, for the site has gone by it', async () => {
    document.cookie = 'NEXT_LOCALE=el; path=/'
    await openAt('/sources')

    expect(replace).not.toHaveBeenCalled()
  })

  it('is not led anywhere without a network, or from the page that stands in for one', async () => {
    await openAt('/offline', 'all', true)
    expect(replace).not.toHaveBeenCalled()

    document.cookie = 'NEXT_LOCALE=; path=/; max-age=0'
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    await openAt('/sources')
    expect(replace).not.toHaveBeenCalled()
  })
})
