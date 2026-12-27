import type * as React from 'react'
import type { RenderResult } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { stubScreen } from '@altshelf/vitest-config/match-media'
import { TabSelection } from '@/components/storefront/tab-selection'
import { render } from '../../helpers/render'

/** Where the bar's tabs stand, which jsdom does not lay out. */
const LEFT: Record<string, number> = { '/': 4, '/apps': 84, '/games': 164 }

/** Every animation begun, by its frames. */
const moves: (Keyframe[] | PropertyIndexedKeyframes | null)[] = []

interface BarProps {
  current: string | undefined
  /** In the page and not drawn, as the bar of a page that has been left is. */
  isLeft?: boolean
}

/** The bar of a page inside this tab. Nothing is current on Search, which is beside the tabs. */
function Bar(props: BarProps) {
  return (
    <ul data-slot='tab-bar-tabs' hidden={props.isLeft === true}>
      {Object.keys(LEFT).map((href) => (
        <li key={href}>
          <a href={href}>{href === props.current ? <TabSelection /> : null}</a>
        </li>
      ))}
    </ul>
  )
}

let view: RenderResult | undefined

/** The bar lights another tab, as it does at a press and when a page comes. */
function goTo(current: string | undefined): void {
  const page = <Bar current={current} />
  if (view === undefined) {
    view = render(page, { device: 'phone' })
  } else {
    view.rerender(page)
  }
}

beforeEach(() => {
  view = undefined
  moves.length = 0
  stubScreen({ width: 390, hasTouch: true })
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return new DOMRect(LEFT[this.closest('li')?.querySelector('a')?.getAttribute('href') ?? '/'] ?? 0, 0, 80, 54)
  })
  vi.spyOn(HTMLElement.prototype, 'getClientRects').mockImplementation(function (this: HTMLElement) {
    return (this.closest('[hidden]') === null ? [new DOMRect()] : []) as unknown as DOMRectList
  })
  vi.spyOn(HTMLElement.prototype, 'animate').mockImplementation((frames) => {
    moves.push(frames)
    return new EventTarget() as Animation
  })
})

describe('the fill behind the current tab', () => {
  it('slides from the tab that was lit to the one that is, and nothing else about it changes', () => {
    goTo('/')
    goTo('/games')

    expect(moves).toEqual([{ translate: ['-160px', '0px'] }])
  })

  it('has nothing to slide from as the page opens, nor where the tab stays the same', () => {
    goTo('/apps')
    goTo('/apps')

    expect(moves).toEqual([])
  })

  it('has nothing to slide from after Search, where no tab was lit', async () => {
    goTo('/apps')
    goTo(undefined)
    await Promise.resolve()
    goTo('/games')

    expect(moves).toEqual([])
  })

  it('slides once for a press that came before the layout had the bar, whose page then brings a bar of its own', () => {
    const page = (first: React.ReactNode, second?: React.ReactNode) => (
      <>
        <div key='first'>{first}</div>
        <div key='second'>{second}</div>
      </>
    )
    const site = render(page(<Bar current='/' />), { device: 'phone' })
    site.rerender(page(<Bar current='/games' />))
    // The bar that is left says its own page again, out of sight, and the next one is there with Games lit.
    site.rerender(page(<Bar current='/' isLeft />))
    site.rerender(page(null, <Bar current='/games' />))

    expect(moves).toEqual([{ translate: ['-160px', '0px'] }])
  })

  it('is at its place at once for a reader who asked for less motion', () => {
    vi.spyOn(window, 'matchMedia').mockImplementation(
      (query) =>
        Object.assign(new EventTarget(), { matches: query.includes('reduced-motion') }) as unknown as MediaQueryList
    )
    goTo('/')
    goTo('/games')

    expect(moves).toEqual([])
  })

  it('stays where it is in a bar that is not drawn, as the one of another device is not', () => {
    vi.spyOn(HTMLElement.prototype, 'getClientRects').mockReturnValue([] as unknown as DOMRectList)
    goTo('/')
    goTo('/games')

    expect(moves).toEqual([])
  })
})
