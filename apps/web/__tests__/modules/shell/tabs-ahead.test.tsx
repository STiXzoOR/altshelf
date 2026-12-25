import { AppRouterContext, type AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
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

const open = () =>
  render(
    <AppRouterContext.Provider value={router}>
      <Ahead />
    </AppRouterContext.Provider>
  )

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

    expect(asked()).toEqual(['/apps', '/games', '/sources', '/'])
    expect(prefetch.mock.calls.every((call) => call[1]?.kind === 'full')).toBe(true)
  })

  it('are not asked for by a reader who saves data', () => {
    Object.defineProperty(navigator, 'connection', { configurable: true, value: { saveData: true } })
    open()
    idle()
    idle()

    expect(asked()).toEqual([])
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
