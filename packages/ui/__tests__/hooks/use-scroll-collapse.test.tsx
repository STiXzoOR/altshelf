import * as React from 'react'
import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useScrollCollapse } from '../../src/hooks/use-scroll-collapse'

/**
 * The M8 large title collapses into the nav bar when it leaves the viewport. An IntersectionObserver on a sentinel
 * answers that without reading layout, which a scroll handler measuring `getBoundingClientRect` would do on every
 * frame.
 */

/** The one field of an IntersectionObserverEntry this hook reads. */
interface Sighting {
  isIntersecting: boolean
}

let observed: Element[] = []
let fire: (entries: Sighting[]) => void = () => undefined
const disconnect = vi.fn()

beforeEach(() => {
  observed = []
  disconnect.mockClear()
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: Sighting[]) => void) {
        fire = callback
      }
      observe(element: Element) {
        observed.push(element)
      }
      disconnect = disconnect
      unobserve = vi.fn()
      takeRecords = vi.fn()
      root = null
      rootMargin = ''
      thresholds = []
    }
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

/** Renders the hook with a ref already pointing at an element, as a component would after its first paint. */
function renderWithSentinel() {
  const element = document.createElement('div')

  return renderHook(() => {
    const ref = React.useRef<HTMLDivElement | null>(element)
    return useScrollCollapse(ref)
  })
}

describe('useScrollCollapse', () => {
  it('starts uncollapsed', () => {
    expect(renderWithSentinel().result.current).toBe(false)
  })

  it('observes the sentinel', () => {
    renderWithSentinel()

    expect(observed).toHaveLength(1)
  })

  it('collapses when the sentinel leaves the viewport', () => {
    const hook = renderWithSentinel()

    fire([{ isIntersecting: false }])
    hook.rerender()

    expect(hook.result.current).toBe(true)
  })

  it('expands again when the sentinel returns', () => {
    const hook = renderWithSentinel()

    fire([{ isIntersecting: false }])
    hook.rerender()
    fire([{ isIntersecting: true }])
    hook.rerender()

    expect(hook.result.current).toBe(false)
  })

  it('disconnects on unmount', () => {
    renderWithSentinel().unmount()

    expect(disconnect).toHaveBeenCalled()
  })

  it('does nothing without a sentinel', () => {
    const hook = renderHook(() => useScrollCollapse(React.createRef<HTMLDivElement>()))

    expect(hook.result.current).toBe(false)
    expect(observed).toHaveLength(0)
  })
})
