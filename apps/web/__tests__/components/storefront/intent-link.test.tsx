import type { AppRouterInstance } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { AppRouterContext } from 'next/dist/shared/lib/app-router-context.shared-runtime'
import { fireEvent, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { render } from '../../helpers/render.tsx'

/**
 * What Next watches for coming into view. It makes its one observer when it is imported and jsdom has none, so this one
 * is there first; a link Next watches is a link it prefetches on sight.
 */
const watched = vi.hoisted(() => {
  const elements = new Set<Element>()

  class RecordingObserver {
    observe(element: Element): void {
      elements.add(element)
    }
    unobserve(element: Element): void {
      elements.delete(element)
    }
    disconnect(): void {}
  }
  vi.stubGlobal('IntersectionObserver', RecordingObserver)

  return elements
})

const intent = await import('@/components/storefront/intent-link')
const navigation = await import('@/i18n/navigation')
const IntentLink = intent.IntentLink
const Link = navigation.Link

const prefetch = vi.fn<AppRouterInstance['prefetch']>()
const router: AppRouterInstance = {
  back: () => {},
  forward: () => {},
  refresh: () => {},
  push: () => {},
  replace: () => {},
  prefetch,
  bfcacheId: 'test'
}

const show = (ui: React.ReactNode) => render(<AppRouterContext.Provider value={router}>{ui}</AppRouterContext.Provider>)

afterEach(() => {
  prefetch.mockClear()
})

describe('a link that prefetches on intent', () => {
  it('does not prefetch when it scrolls into view', () => {
    show(
      <>
        <Link href='/sources'>On sight</Link>
        <IntentLink href='/apps'>On intent</IntentLink>
      </>
    )

    expect(watched).toContain(screen.getByRole('link', { name: 'On sight' }))
    expect(watched).not.toContain(screen.getByRole('link', { name: 'On intent' }))
    expect(prefetch).not.toHaveBeenCalled()
  })

  it.each([
    ['pointer enter', fireEvent.pointerEnter],
    ['focus', fireEvent.focus],
    ['touch start', fireEvent.touchStart]
  ])('prefetches on %s', (_name, reach) => {
    show(<IntentLink href='/apps'>Apps</IntentLink>)
    reach(screen.getByRole('link'))

    expect(prefetch).toHaveBeenCalledTimes(1)
    expect(prefetch.mock.calls[0]?.[0]).toBe('/apps')
  })

  it('prefetches once on pointer enter, focus or touch start', () => {
    show(<IntentLink href='/apps'>Apps</IntentLink>)
    const link = screen.getByRole('link')
    fireEvent.pointerEnter(link)
    fireEvent.focus(link)
    fireEvent.touchStart(link)

    expect(prefetch).toHaveBeenCalledTimes(1)
  })

  it('prefetches again when it points somewhere else', () => {
    const shown = show(<IntentLink href='/apps?page=2'>Next</IntentLink>)
    fireEvent.pointerEnter(screen.getByRole('link'))
    shown.rerender(
      <AppRouterContext.Provider value={router}>
        <IntentLink href='/apps?page=3'>Next</IntentLink>
      </AppRouterContext.Provider>
    )
    fireEvent.pointerEnter(screen.getByRole('link'))

    expect(prefetch.mock.calls.map(([href]) => href)).toEqual(['/apps?page=2', '/apps?page=3'])
  })

  it('still tells whoever rendered it', () => {
    const onPointerEnter = vi.fn<() => void>()
    const onFocus = vi.fn<() => void>()
    const onTouchStart = vi.fn<() => void>()
    show(
      <IntentLink href='/apps' onPointerEnter={onPointerEnter} onFocus={onFocus} onTouchStart={onTouchStart}>
        Apps
      </IntentLink>
    )
    const link = screen.getByRole('link')
    fireEvent.pointerEnter(link)
    fireEvent.focus(link)
    fireEvent.touchStart(link)

    expect(onPointerEnter).toHaveBeenCalledTimes(1)
    expect(onFocus).toHaveBeenCalledTimes(1)
    expect(onTouchStart).toHaveBeenCalledTimes(1)
  })
})
