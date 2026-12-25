import type * as React from 'react'
import { act, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { Ambient } from '@/components/storefront/ambient'
import { HubChrome } from '@/modules/hub/chrome'
import { stubMatchMediaAtWidth } from '../../helpers/match-media'
import { render } from '../../helpers/render'

/**
 * The page wash (redesign §4.3, recipe A) and the strip of cards it follows. The chrome's root is what the wash
 * measures against, so that it runs under the floating sidebar; a stand-in root is supplied here.
 */
const ONE = 'https://raw.githubusercontent.com/example/altsource/main/one.png'
const TWO = 'https://raw.githubusercontent.com/example/altsource/main/two.png'

const VIOLET = { '--tint': 'oklch(0.55 0.27 297)' } as React.CSSProperties
const washOf = (art: string) => ({ art, tint: VIOLET })

function renderAmbient(washes: React.ComponentProps<typeof Ambient>['washes'] = [washOf(ONE), washOf(TWO)]) {
  const view = render(
    <div data-testid='chrome-root' className='relative isolate'>
      <main>
        <Ambient washes={washes} label='Featured' words={SHELF_WORDS} dots={dotsFor(washes.length)}>
          {washes.map((_, index) => (
            <div key={index}>Card {index + 1}</div>
          ))}
        </Ambient>
      </main>
    </div>
  )
  const box = view.container.querySelector<HTMLElement>('[data-slot="ambient"]')
  const layers = () => [...view.container.querySelectorAll<HTMLElement>('[data-slot="ambient-layer"]')]
  return { view, box, layers }
}

/** The strip at rest on another card. jsdom lays nothing out, so a card is as wide as the strip. */
function scrollToCard(index: number): void {
  const list = screen.getByRole('group', { name: 'Featured' })
  Object.defineProperty(list, 'clientWidth', { value: 1000, configurable: true })
  Object.defineProperty(list, 'scrollLeft', { value: index * 1000, configurable: true })
  vi.useFakeTimers()
  act(() => {
    list.dispatchEvent(new Event('scroll'))
    vi.advanceTimersByTime(200)
  })
  vi.useRealTimers()
}

const isPositioned = (element: Element): boolean => /(^| )(relative|absolute|fixed|sticky)( |$)/.test(element.className)

const SHELF_WORDS = { previous: 'Scroll back', next: 'Scroll forward' }
const dotsFor = (count: number) => ({
  label: 'Pages',
  pages: Array.from({ length: count }, (_, index) => `Page ${index + 1}`)
})

beforeEach(() => stubMatchMediaAtWidth(1440))
afterEach(() => vi.unstubAllGlobals())

describe('ambient', () => {
  it('lays the wash in the chrome root behind everything and the strip follows its page', () => {
    const shown = renderAmbient()

    expect(shown.box).toHaveClass('absolute', 'inset-x-0', 'top-0', '-z-10', 'overflow-hidden', 'pointer-events-none')
    expect(shown.box).toHaveAttribute('aria-hidden', 'true')
    let ancestor = shown.box?.parentElement ?? null
    while (ancestor !== null && !isPositioned(ancestor)) {
      ancestor = ancestor.parentElement
    }
    expect(ancestor).toBe(screen.getByTestId('chrome-root'))

    expect(shown.layers().map((layer) => layer.hasAttribute('data-active'))).toEqual([true, false])
    scrollToCard(1)
    expect(shown.layers().map((layer) => layer.hasAttribute('data-active'))).toEqual([false, true])
  })

  it('measures against the root of the hub it is on, so it runs under the sidebar and behind the bars', () => {
    const view = render(
      <HubChrome section='apps'>
        <Ambient washes={[washOf(ONE)]} label='Featured' words={SHELF_WORDS} dots={dotsFor(1)}>
          <div>Card</div>
        </Ambient>
      </HubChrome>
    )
    let ancestor = view.container.querySelector('[data-slot="ambient"]')?.parentElement ?? null
    while (ancestor !== null && !isPositioned(ancestor)) {
      ancestor = ancestor.parentElement
    }

    expect(ancestor).toHaveAttribute('data-slot', 'hub-chrome')
    expect(ancestor).toContainElement(view.container.querySelector('[data-slot="storefront-sidebar"]'))
  })

  it('costs no paint once it has scrolled away', () => {
    expect(renderAmbient().box).toHaveClass('[content-visibility:auto]')
  })

  it('is as tall as the approved wash, and not the page', () => {
    const shown = renderAmbient()

    expect(shown.box).toHaveClass('h-160')
    expect(shown.box).not.toHaveClass('h-full')
  })

  it('lays each card’s picture over its colour, once, with one veil over them all', () => {
    const shown = renderAmbient()
    const [first] = shown.layers()

    expect(first).toHaveClass('ambient-layer', 'bg-tint')
    expect(first?.style.getPropertyValue('--tint')).toBe('oklch(0.55 0.27 297)')
    expect(first?.querySelectorAll('img')).toHaveLength(1)
    expect(first?.querySelector('[data-slot="ambient-art"]')).toHaveClass('ambient-glow', 'object-fill')
    expect(first?.querySelector('[data-slot="ambient-art"]')?.getAttribute('src')).toContain(encodeURIComponent(ONE))
    expect(shown.box?.querySelectorAll('[data-slot="ambient-veil"]')).toHaveLength(1)
    expect(first?.querySelector('[data-slot="ambient-veil"]')).toBeNull()
  })

  it('lays the picture over the key colour, unlit, where the publisher chose none', () => {
    const [first] = renderAmbient([{ art: ONE }]).layers()

    expect(first?.querySelector('[data-slot="ambient-art"]')).toHaveClass('ambient-art')
  })

  it('fetches a thumbnail, the first at once and the rest when they are near', () => {
    const shown = renderAmbient()
    const arts = shown.layers().map((layer) => layer.querySelector('[data-slot="ambient-art"]'))

    expect(arts[0]).toHaveAttribute('sizes', '128px')
    expect(arts[0]).not.toHaveAttribute('loading', 'lazy')
    expect(arts[1]).toHaveAttribute('loading', 'lazy')
  })

  it('gives the page the wash’s own top colour, of the card in view, in each scheme', () => {
    const top = (name: string) => ({ light: `oklch(0.8 0.1 ${name})`, dark: `oklch(0.2 0.1 ${name})` })
    const shown = renderAmbient([{ ...washOf(ONE), top: top('10') }, { ...washOf(TWO), top: top('20') }, undefined])
    const style = () => shown.view.container.querySelectorAll('style[data-slot="page-top"]')

    expect(style()).toHaveLength(1)
    expect(style()[0]?.textContent).toBe(':root{--page-top:oklch(0.8 0.1 10)}.dark{--page-top:oklch(0.2 0.1 10)}')
    scrollToCard(1)
    expect(style()).toHaveLength(1)
    expect(style()[0]?.textContent).toContain('oklch(0.8 0.1 20)')
    // A mature card has no wash, so the page's top is its ground.
    scrollToCard(2)
    expect(style()).toHaveLength(0)
  })

  it('renders no layer for a card whose artwork must not be painted', () => {
    const shown = renderAmbient([undefined, washOf(TWO)])

    expect(shown.layers()).toHaveLength(1)
    expect(shown.layers()[0]).not.toHaveAttribute('data-active')
    scrollToCard(1)
    expect(shown.layers()[0]).toHaveAttribute('data-active')
  })

  it('paints nothing at all when no card has artwork to give', () => {
    expect(renderAmbient([undefined, undefined]).box).toBeNull()
  })

  it('keeps a layer for the current card and its neighbours alone, so twelve cards do not load twelve', () => {
    const shown = renderAmbient(Array.from({ length: 12 }, (_, index) => washOf(`${ONE}?${index}`)))

    expect(shown.layers()).toHaveLength(2)
    scrollToCard(5)
    expect(shown.layers()).toHaveLength(3)
  })

  it('shows two cards side by side where there is room, and one on a phone', () => {
    renderAmbient()

    expect(screen.getByRole('group', { name: 'Featured' })).toHaveClass(
      'shelf-cols-1',
      'tablet:shelf-cols-2',
      'desktop:shelf-cols-2',
      'shelf-gap-4'
    )
  })

  it('has no axe violations', async () => {
    const shown = renderAmbient()
    const results = await axe(shown.view.container)

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
})
