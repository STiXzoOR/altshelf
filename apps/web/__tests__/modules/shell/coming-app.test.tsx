import * as React from 'react'
import { LayoutRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { act, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import { announceApp, forgetComing } from '@/modules/shell/coming-app'
import { LastingTabBar } from '@/modules/shell/lasting-tab-bar'
import { OpenTabs } from '@/modules/shell/open-tabs'
import { render } from '../../helpers/render'

const HREF = `/apps/${DELTA.app.bundleId}`

type Place = NonNullable<React.ContextType<typeof LayoutRouterContext>>

/** The router's outlet: the page its context says. */
function Outlet() {
  const url = React.useContext(LayoutRouterContext)?.url ?? ''
  return <main data-page={url}>{url}</main>
}
const OUTLET = <Outlet />

const siteAt = (pathname: string) => (
  <PathnameContext.Provider value={pathname}>
    <LastingTabBar>
      <LayoutRouterContext.Provider value={{ url: pathname } as Place}>
        <OpenTabs>{OUTLET}</OpenTabs>
      </LayoutRouterContext.Provider>
    </LastingTabBar>
  </PathnameContext.Provider>
)

const idle = () => {
  act(() => {
    vi.advanceTimersByTime(2000)
  })
}
const press = () => {
  act(() => announceApp({ href: HREF, listing: DELTA }))
}
const head = () => screen.queryByRole('heading', { level: 1, name: 'Delta' })

beforeEach(() => {
  stubScreen({ width: 390, hasTouch: true })
  vi.useFakeTimers()
  vi.stubGlobal('requestIdleCallback', undefined)
  window.history.replaceState(null, '', '/apps')
  vi.spyOn(window, 'scrollTo').mockImplementation((_x, y) => {
    Object.defineProperty(window, 'scrollY', { configurable: true, value: y })
  })
  window.scrollTo(0, 900)
})
afterEach(() => {
  act(() => forgetComing())
  Reflect.deleteProperty(window, 'scrollY')
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('an app that is on its way', () => {
  it('has its head in the page’s place at the press, from its top, and the page it was pressed on is hidden', () => {
    render(siteAt('/apps'))
    idle()
    press()

    expect(head()).toBeVisible()
    expect(document.querySelector('[data-page="/apps"]')).not.toBeVisible()
    expect(window.scrollY).toBe(0)
  })

  it('gives its place to the page once that has come', () => {
    const view = render(siteAt('/apps'))
    idle()
    press()
    view.rerender(siteAt(HREF))

    expect(head()).toBeNull()
    expect(document.querySelector(`[data-page="${HREF}"]`)).toBeVisible()
  })

  it('leaves the reader where they were if they go elsewhere in the same place', () => {
    render(siteAt('/apps'))
    idle()
    press()
    expect(head()).toBeVisible()
    act(() => forgetComing())

    expect(document.querySelector('[data-page="/apps"]')).toBeVisible()
    expect(window.scrollY).toBe(900)
  })

  it('has the page before it where the reader left it, for a step back', () => {
    const view = render(siteAt('/apps'))
    idle()
    press()
    expect(head()).toBeVisible()
    view.rerender(siteAt(HREF))
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    view.rerender(siteAt('/apps'))

    expect(window.scrollY).toBe(900)
  })

  it('is not at the old place for a tab that is pressed', () => {
    const view = render(siteAt('/apps'))
    idle()
    press()
    expect(head()).toBeVisible()
    view.rerender(siteAt(HREF))
    view.rerender(siteAt('/apps'))

    expect(window.scrollY).toBe(0)
  })

  it('has no head on a desktop, whose sidebar is part of the page', () => {
    stubScreen({ width: 1440 })
    render(siteAt('/apps'))
    idle()
    press()

    expect(head()).toBeNull()
  })
})
