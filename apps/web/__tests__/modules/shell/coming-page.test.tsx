import * as React from 'react'
import { LayoutRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { PathnameContext, SearchParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { act, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DELTA, STIX } from '@altshelf/constants/test-support/catalog'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import type { TabItem } from '@/components/storefront/tab-bar'
import { announce, forgetComing, markPending } from '@/modules/shell/coming-page'
import { LastingTabBar, PageTabBar } from '@/modules/shell/lasting-tab-bar'
import { OpenTabs } from '@/modules/shell/open-tabs'
import { render } from '../../helpers/render'

const HREF = `/apps/${DELTA.app.bundleId}`

type Place = NonNullable<React.ContextType<typeof LayoutRouterContext>>

/** The router's outlet: the page its context says. */
function Outlet() {
  const url = React.useContext(LayoutRouterContext)?.url ?? ''
  return (
    <main data-page={url}>
      {url}
      <PageTabBar placement='bottom' label='Tabs' tabs={TABS} search={SEARCH} />
    </main>
  )
}
const TABS: TabItem[] = []
const SEARCH = { href: '/search', label: 'Search', current: false }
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
  act(() => announce({ kind: 'app', href: HREF, listing: DELTA }))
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
  // jsdom has none.
  window.history.scrollRestoration = 'auto'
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

  it('has no Get, because a sheet that opened from it would shut as the page comes', () => {
    render(siteAt('/apps'))
    idle()
    press()

    expect(head()).toBeVisible()
    expect(document.querySelector('[data-slot="coming-head"] button')).toBeNull()
  })

  it('stays while a tab is asked for instead, until that is due, and the reader’s place with it', () => {
    render(siteAt('/apps'))
    idle()
    press()
    act(() => announce({ kind: 'tab', href: '/games', title: 'Games' }))
    expect(head()).toBeVisible()
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(screen.getByRole('heading', { level: 1, name: 'Games' })).toBeVisible()

    act(() => forgetComing())
    expect(window.scrollY).toBe(900)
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

  it('has the browser restore nothing on that page meanwhile, because it has stored the top of the head', () => {
    const view = render(siteAt('/apps'))
    idle()
    press()
    expect(window.history.scrollRestoration).toBe('manual')
    view.rerender(siteAt(HREF))
    expect(window.history.scrollRestoration).toBe('auto')

    window.history.scrollRestoration = 'manual'
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'))
    })
    view.rerender(siteAt('/apps'))
    expect(window.history.scrollRestoration).toBe('manual')
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(window.history.scrollRestoration).toBe('auto')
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

  it('may be a source, whose head has its name', () => {
    render(siteAt('/sources'))
    window.history.replaceState(null, '', '/sources')
    idle()
    act(() => announce({ kind: 'source', href: '/sources/stix', source: STIX }))

    expect(screen.getByRole('heading', { level: 1, name: STIX.name })).toBeVisible()
  })
})

describe('a tab that is on its way', () => {
  const title = () => screen.queryByRole('heading', { level: 1, name: 'Games' })
  const pressGames = () => {
    act(() => announce({ kind: 'tab', href: '/games', title: 'Games' }))
  }

  it('has its title once it is late, and not where it comes at once', () => {
    const view = render(siteAt('/apps'))
    idle()
    pressGames()
    expect(title()).toBeNull()
    act(() => {
      vi.advanceTimersByTime(100)
    })
    expect(title()).toBeVisible()

    view.rerender(siteAt('/games'))
    expect(title()).toBeNull()
  })

  it('has none after it has come', () => {
    const view = render(siteAt('/apps'))
    idle()
    pressGames()
    view.rerender(siteAt('/games'))
    idle()

    expect(title()).toBeNull()
  })

  it('is not on its way where the reader is on it already', () => {
    render(siteAt('/games'))
    window.history.replaceState(null, '', '/games')
    idle()
    pressGames()
    idle()

    expect(document.querySelector('[data-page="/games"]')).toBeVisible()
    expect(document.querySelector('[data-slot="coming-head"]')).toBeNull()
  })
})

describe('a link that looks pressed', () => {
  const linkTo = (href: string) => Object.assign(document.createElement('a'), { href })

  it('does so until its page is there, though only the query of the address changes', () => {
    const link = linkTo('/apps?page=2')
    const view = render(
      <SearchParamsContext.Provider value={new URLSearchParams()}>{siteAt('/apps')}</SearchParamsContext.Provider>
    )
    act(() => markPending(link, link.pathname + link.search))
    expect(link).toHaveAttribute('data-pending')
    view.rerender(
      <SearchParamsContext.Provider value={new URLSearchParams('page=2')}>
        {siteAt('/apps')}
      </SearchParamsContext.Provider>
    )

    expect(link).not.toHaveAttribute('data-pending')
  })

  it('does not where it leads to the very page the reader is on', () => {
    const link = linkTo('/apps')
    act(() => markPending(link, link.pathname + link.search))

    expect(link).not.toHaveAttribute('data-pending')
  })
})
