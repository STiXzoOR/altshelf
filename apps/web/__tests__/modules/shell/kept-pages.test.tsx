import * as React from 'react'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { forgetPages, KeepPage } from '@/modules/shell/kept-pages'
import { render } from '../../helpers/render'

/** The router, as far as this is concerned: it changes the address, and says so. */
function Site() {
  const [page, setPage] = React.useState({ path: '/' })

  return (
    <PathnameContext.Provider value={page.path}>
      <KeepPage />
      <button type='button' onClick={() => setPage({ path: window.location.pathname })}>
        Go
      </button>
    </PathnameContext.Provider>
  )
}

const controller = { postMessage: vi.fn() }
const active = { postMessage: vi.fn() }

const withWorker = (container: object) => {
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: container })
}

const visit = (path: string) => window.history.replaceState(null, '', path)

const kept = (worker: typeof controller) => worker.postMessage.mock.calls.map((call) => call[0])

const keep = (path: string) => ({
  type: 'CACHE_URLS',
  payload: { urlsToCache: [[path, { cache: 'no-cache' }]] }
})

beforeEach(() => {
  withWorker({ controller, ready: Promise.resolve({ active }) })
})

afterEach(() => {
  controller.postMessage.mockClear()
  active.postMessage.mockClear()
  visit('/')
  vi.restoreAllMocks()
  Reflect.deleteProperty(navigator, 'serviceWorker')
  document.cookie = 'altshelf-store=; path=/; max-age=0'
})

describe('the page a reader is on', () => {
  it('is kept when it was opened before there was a worker to keep it', async () => {
    withWorker({ controller: null, ready: Promise.resolve({ active }) })
    visit('/apps?q=delta')
    render(<KeepPage />, { pathname: '/apps' })
    await act(async () => {})

    expect(kept(active)).toEqual([keep('/apps?q=delta')])
  })

  it('is not asked for again when the worker brought it', async () => {
    render(<KeepPage />)
    await act(async () => {})

    expect(kept(controller)).toEqual([])
  })

  it('is kept as a document after a navigation inside the site, once, and not for a change of its query', async () => {
    const view = render(<Site />)
    const go = async (path: string) => {
      visit(path)
      await act(async () => view.getByRole('button').click())
    }
    await go('/apps')
    await go('/apps?q=d')
    await go('/apps?q=de')

    expect(kept(controller)).toEqual([keep('/apps')])
  })

  it('is not asked for without a network', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    withWorker({ controller: null, ready: Promise.resolve({ active }) })
    render(<KeepPage />)
    await act(async () => {})

    expect(kept(active)).toEqual([])
  })

  it('needs no worker', () => {
    Reflect.deleteProperty(navigator, 'serviceWorker')

    expect(() => render(<KeepPage />)).not.toThrow()
    expect(() => forgetPages()).not.toThrow()
  })
})

describe('a store switch', () => {
  it('tells the worker at once, so it knows before the new page is asked for', () => {
    forgetPages()

    expect(kept(controller)).toEqual([{ type: 'FORGET_PAGES' }])
  })

  it('tells the worker of a page that it does not serve, too', async () => {
    withWorker({ controller: null, ready: Promise.resolve({ active }) })
    forgetPages()
    await act(async () => {})

    expect(kept(active)).toEqual([{ type: 'FORGET_PAGES' }])
  })
})
