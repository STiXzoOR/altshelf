import { PathnameContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { GameController03Icon, Layers01Icon } from '@hugeicons/core-free-icons'
import { act, createEvent, fireEvent, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DELTA } from '@altshelf/constants/test-support/catalog'
import { TabBar } from '@/components/storefront/tab-bar'
import { announce, comingNow, forgetComing } from '@/modules/shell/coming-page'
import { render } from '../../helpers/render'

/** A tab shows the touch, whatever the network does: the next page can be seconds away, and says nothing until then. */
const barAt = (current: '/apps' | '/games' | '/search', at?: string) => (
  <TabBar
    at={at}
    placement='bottom'
    tabs={[
      { href: '/apps', label: 'Apps', icon: Layers01Icon, current: current === '/apps' },
      { href: '/games', label: 'Games', icon: GameController03Icon, current: current === '/games' }
    ]}
    search={{ href: '/search', label: 'Search', current: current === '/search' }}
    label='Tabs'
  />
)

const link = (name: string) => screen.getByRole('link', { name })
const filled = () => document.querySelector('[data-slot="tab-bar-selection"]')?.closest('a')?.textContent
const selected = () => document.querySelector('[data-slot="tab-bar-tab"].font-semibold')?.textContent
const press = (name: string, options: object = {}) => fireEvent.pointerDown(link(name), { button: 0, ...options })

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  act(() => forgetComing())
  vi.useRealTimers()
})

describe('a pressed tab', () => {
  it('is lit from the touch on, before there is a click or a page', () => {
    render(barAt('/apps'))
    press('Games')

    expect(link('Games')).toHaveClass('font-semibold')
    expect(link('Games').querySelector('svg')).toHaveClass('text-primary')
    expect(link('Apps')).toHaveClass('font-medium')
    expect(link('Apps').querySelector('svg')).not.toHaveClass('text-primary')
  })

  it('has the fill at the click, whatever becomes of the page', () => {
    render(barAt('/apps'))
    press('Games')
    expect(filled()).toBe('Apps')

    fireEvent.click(link('Games'))
    expect(filled()).toBe('Games')
  })

  it('asks once for a tab that is on its way, however often it is pressed, and another one still counts', () => {
    render(barAt('/apps'))
    const games = createEvent.click(link('Games'))
    const again = createEvent.click(link('Games'))
    fireEvent(link('Games'), games)
    fireEvent(link('Games'), again)
    expect(again.defaultPrevented).toBe(true)
    expect(filled()).toBe('Games')

    fireEvent.click(link('Apps'))
    expect(filled()).toBe('Apps')
    act(() => forgetComing())
  })

  it('takes back the app that was asked for before, where the tab is the page the reader is on', () => {
    window.history.replaceState(null, '', '/apps')
    render(barAt('/apps'))
    act(() => announce({ kind: 'app', href: '/apps/one', listing: DELTA }))
    fireEvent.click(link('Apps'))

    expect(comingNow()).toBeUndefined()
    window.history.replaceState(null, '', '/')
  })

  it('is not yet the page the reader is on, for who is told in words', () => {
    render(barAt('/apps'))
    press('Games')

    expect(link('Apps')).toHaveAttribute('aria-current', 'page')
    expect(link('Games')).not.toHaveAttribute('aria-current')
  })

  it('answers a press of Search too, which takes the selection away from the tabs', () => {
    render(barAt('/apps'))
    press('Search')

    expect(link('Search')).toHaveClass('text-primary')
    expect(selected()).toBeUndefined()
  })

  it('gives the selection back when the touch becomes something else', () => {
    render(barAt('/apps'))
    press('Games')
    fireEvent.pointerCancel(link('Games'))

    expect(selected()).toBe('Apps')
  })

  it('gives it back when the finger lifts and no click follows', () => {
    render(barAt('/apps'))
    press('Games')
    fireEvent.pointerUp(link('Games'))
    act(() => {
      vi.advanceTimersByTime(1000)
    })

    expect(selected()).toBe('Apps')
  })

  it('keeps it after the click, for as long as the page takes', () => {
    render(barAt('/apps'))
    press('Games')
    fireEvent.pointerUp(link('Games'))
    fireEvent.click(link('Games'))
    act(() => {
      vi.advanceTimersByTime(10_000)
    })

    expect(selected()).toBe('Games')
  })

  it('answers a key as well, which has no touch before its click', () => {
    render(barAt('/apps'))
    fireEvent.click(link('Games'))

    expect(selected()).toBe('Games')
  })

  it.each([{ button: 1 }, { metaKey: true }, { ctrlKey: true }, { shiftKey: true }, { altKey: true }])(
    'stays where it is for a press that opens another tab of the browser: %o',
    (options) => {
      render(barAt('/apps'))
      press('Games', options)
      fireEvent.click(link('Games'), options)

      expect(selected()).toBe('Apps')
    }
  )

  it('is forgotten once the page has changed', () => {
    const view = render(barAt('/search'))
    press('Apps')
    view.rerender(barAt('/apps'))
    // A search from the page itself, which is another section at the same address.
    view.rerender(barAt('/search'))

    expect(selected()).toBeUndefined()
  })

  it('stays while the address is the next page’s and the bar still the last one’s, or the fill would go back and forth', () => {
    const at = (pathname: string) => (
      <PathnameContext.Provider value={pathname}>{barAt('/apps', '/apps')}</PathnameContext.Provider>
    )
    const view = render(at('/apps'))
    fireEvent.click(link('Games'))
    view.rerender(at('/games'))

    expect(filled()).toBe('Games')
  })

  it('is forgotten when another page of the same tab comes instead', () => {
    const view = render(barAt('/apps', '/apps/one'))
    fireEvent.click(link('Games'))
    view.rerender(barAt('/apps', '/apps/two'))

    expect(filled()).toBe('Apps')
    expect(selected()).toBe('Apps')
  })

  it.each(['popstate', 'pageshow'])('is forgotten when the reader is back on the page: %s', (type) => {
    render(barAt('/apps'))
    fireEvent.click(link('Games'))
    act(() => {
      window.dispatchEvent(Object.assign(new Event(type), { persisted: true }))
    })

    expect(selected()).toBe('Apps')
  })
})
