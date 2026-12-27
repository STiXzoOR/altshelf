import * as React from 'react'
import { Layers01Icon, News01Icon } from '@hugeicons/core-free-icons'
import { act, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SidebarPanel } from '@/components/storefront/sidebar-panel'
import { LastingTabBar, PageTabBar, useHoldBar } from '@/modules/shell/lasting-tab-bar'
import { render, renderOnServer } from '../../helpers/render'

interface PageProps {
  current: '/' | '/apps'
}

function Page(props: PageProps) {
  return (
    <main>
      {props.current}
      <PageTabBar
        placement='bottom'
        label='Tabs'
        tabs={[
          { href: '/', label: 'Today', icon: News01Icon, current: props.current === '/' },
          { href: '/apps', label: 'Apps', icon: Layers01Icon, current: props.current === '/apps' }
        ]}
        search={{ href: '/search', label: 'Search', current: false }}
      />
    </main>
  )
}

/** An iPad's page, whose bar has the sidebar's button. */
function PadPage() {
  return (
    <main>
      <PageTabBar
        placement='top'
        label='Tabs'
        tabs={[{ href: '/', label: 'Today', icon: News01Icon, current: true }]}
        search={{ href: '/search', label: 'Search', current: false }}
        sidebarToggle={
          <SidebarPanel label='Sidebar' toggleLabel='Show sidebar' closeLabel='Close' onInUse={useHoldBar()}>
            <a href='/guide'>Guide</a>
          </SidebarPanel>
        }
      />
    </main>
  )
}

/** The router: another page is another tree under the same layout. */
const siteAt = (current: '/' | '/apps') => (
  <LastingTabBar>
    <Page key={current} current={current} />
  </LastingTabBar>
)

const current = () => document.querySelector('[aria-current="page"]')?.textContent
const idle = () => {
  act(() => {
    vi.advanceTimersByTime(2000)
  })
}
/** The same, and what a panel waits for on its way out. */
const settle = () => act(() => vi.advanceTimersByTimeAsync(2000))

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('requestIdleCallback', undefined)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the tab bar that outlives the page', () => {
  it('is the page’s own in the markup the server sends, with the page’s tab lit', () => {
    const markup = renderOnServer(siteAt('/apps'))

    expect(markup.match(/<nav/g)).toHaveLength(1)
    expect(markup).toMatch(/aria-current="page"[^>]*href="\/apps"|href="\/apps"[^>]*aria-current="page"/)
  })

  it('is one element from page to page, and says where the reader is', () => {
    const view = render(siteAt('/'), { device: 'phone' })
    idle()
    const bar = screen.getByRole('navigation')
    const link = screen.getByRole('link', { name: 'Apps' })
    expect(current()).toBe('Today')

    view.rerender(siteAt('/apps'))
    expect(screen.getByRole('navigation')).toBe(bar)
    expect(screen.getByRole('link', { name: 'Apps' })).toBe(link)
    expect(current()).toBe('Apps')
  })

  it('is not the layout’s before the page has said what is in it, which it does once it is hydrated', () => {
    const view = render(<LastingTabBar>{null}</LastingTabBar>)
    idle()
    view.rerender(siteAt('/'))
    expect(screen.getByRole('main')).toContainElement(screen.getByRole('navigation'))

    idle()
    expect(screen.getByRole('main')).not.toContainElement(screen.getByRole('navigation'))
  })

  it('goes with the last page that had one', () => {
    const view = render(siteAt('/'), { device: 'phone' })
    idle()
    view.rerender(<LastingTabBar>nothing</LastingTabBar>)

    expect(screen.queryByRole('navigation')).toBeNull()
  })

  it('changes hands as soon as the page was found free of a finger, and not in React’s next turn', () => {
    render(siteAt('/'), { device: 'phone' })
    const own = screen.getByRole('navigation')
    // Not in `act`, which would hide the wait.
    vi.advanceTimersByTime(1000)

    expect(screen.getByRole('navigation')).not.toBe(own)
  })

  it('does not change hands under a finger', () => {
    render(siteAt('/'), { device: 'phone' })
    const own = screen.getByRole('navigation')
    fireEvent.touchStart(own)
    idle()
    expect(screen.getByRole('navigation')).toBe(own)

    fireEvent.click(own)
    idle()
    expect(screen.getByRole('navigation')).not.toBe(own)
  })

  it('does not change hands while its sidebar is open, which would close on the reader', async () => {
    render(
      <LastingTabBar>
        <PadPage />
      </LastingTabBar>,
      { device: 'tablet' }
    )
    const own = screen.getByRole('navigation')
    fireEvent.click(screen.getByRole('button', { name: 'Show sidebar' }))
    idle()
    expect(screen.getByRole('dialog', { name: 'Sidebar' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    await settle()
    expect(screen.queryByRole('dialog')).toBeNull()
    await settle()
    expect(own).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Show sidebar' })).toHaveFocus()
  })

  it('is free again when the page goes with its sidebar open', () => {
    const view = render(
      <LastingTabBar>
        <PadPage key='one' />
      </LastingTabBar>,
      { device: 'tablet' }
    )
    fireEvent.click(screen.getByRole('button', { name: 'Show sidebar' }))
    view.rerender(
      <LastingTabBar>
        <PadPage key='two' />
      </LastingTabBar>
    )
    const own = screen.getByRole('navigation')
    idle()

    expect(own).not.toBeInTheDocument()
    expect(screen.getByRole('main')).not.toContainElement(screen.getByRole('navigation'))
  })

  it('takes the focus along, for a reader at a keyboard', () => {
    render(siteAt('/'), { device: 'phone' })
    const own = screen.getByRole('link', { name: 'Apps' })
    act(() => own.focus())
    idle()

    expect(own).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Apps' })).toHaveFocus()
  })

  it('is the page’s own where no layout keeps one', () => {
    render(<Page current='/' />, { device: 'phone' })
    idle()

    expect(screen.getByRole('main')).toContainElement(screen.getByRole('navigation'))
  })
})
