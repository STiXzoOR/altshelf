import { AppRouterContext, type AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { type StubScreen, stubScreen } from '@altshelf/vitest-config/match-media'
import { useTabsAhead } from '@/modules/shell/tabs-ahead'
import { render } from '../../helpers/render'

const PHONE: StubScreen = { width: 390, hasTouch: true }

const prefetch = vi.fn<AppRouterInstance['prefetch']>()
const router = { prefetch } as unknown as AppRouterInstance

function Ahead() {
  useTabsAhead()
  return null
}

const siteAt = (pathname: string) => (
  <AppRouterContext.Provider value={router}>
    <PathnameContext.Provider value={pathname}>
      <Ahead />
    </PathnameContext.Provider>
  </AppRouterContext.Provider>
)

const open = () => render(siteAt('/'))

/** One moment in which the page has nothing to do. */
const idle = () => {
  act(() => {
    vi.advanceTimersByTime(1000)
  })
}

const asked = () => prefetch.mock.calls.map((call) => call[0])

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('requestIdleCallback', undefined)
  prefetch.mockClear()
  stubScreen(PHONE)
})
afterEach(() => {
  Reflect.deleteProperty(navigator, 'connection')
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the tabs a reader has not opened yet', () => {
  it('are asked for whole, one after another, once the page has nothing better to do', () => {
    open()
    expect(asked()).toEqual([])
    idle()
    expect(asked()).toEqual(['/apps'])
    idle()
    idle()
    idle()
    idle()
    idle()

    expect(asked()).toEqual(['/apps', '/games', '/sources', '/search', '/'])
    expect(prefetch.mock.calls.every((call) => call[1]?.kind === 'full')).toBe(true)
  })

  it('are asked for again once the reader has moved, because the router fetches nothing of the page it is at', () => {
    const view = open()
    for (let moment = 0; moment < 5; moment += 1) {
      idle()
    }
    prefetch.mockClear()
    view.rerender(siteAt('/apps'))
    for (let moment = 0; moment < 5; moment += 1) {
      idle()
    }

    expect(asked()).toContain('/')
  })

  it('begin with the tab that was just left, at once, so that a tap straight back asks the network for nothing', () => {
    const view = open()
    view.rerender(siteAt('/apps'))
    expect(asked()).toEqual(['/'])

    view.rerender(siteAt('/games'))
    expect(asked()).toEqual(['/', '/apps'])
    // A page that is no tab has a way back of its own.
    view.rerender(siteAt('/apps/com.rileytestut.Delta'))
    view.rerender(siteAt('/sources'))
    expect(asked()).toEqual(['/', '/apps', '/games'])
  })

  it('are not asked for by a reader who saves data', () => {
    Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } })
    open()
    idle()
    idle()

    expect(asked()).toEqual([])
  })

  it('wait while the page is in a background tab', () => {
    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    open()
    idle()
    idle()
    expect(asked()).toEqual([])

    visibility.mockReturnValue('visible')
    document.dispatchEvent(new Event('visibilitychange'))
    idle()
    expect(asked()).toEqual(['/apps'])
    visibility.mockRestore()
  })

  it('are not asked for on a desktop, which has no tab bar', () => {
    stubScreen({ width: 1440 })
    open()
    idle()
    idle()

    expect(asked()).toEqual([])
  })

  it('are left alone once the page that asked is gone', () => {
    const view = open()
    idle()
    view.unmount()
    idle()

    expect(asked()).toEqual(['/apps'])
  })
})
