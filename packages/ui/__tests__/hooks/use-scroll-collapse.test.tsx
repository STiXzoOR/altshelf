import { renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useScrollCollapse } from '../../src/hooks/use-scroll-collapse'

/**
 * The hook is `useIntersectionObserver` with the answer inverted and a name that says what it is for, so what is
 * worth asserting is the contract the nav bar depends on — a ref to place, and a flag that starts uncollapsed —
 * not that usehooks-ts observes things.
 */

/** The one field of an IntersectionObserverEntry this hook reads. */
interface Sighting {
  isIntersecting: boolean
  /** usehooks-ts confirms the ratio against the observer's thresholds, so a stub entry has to carry one. */
  intersectionRatio: number
  target: Element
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
      thresholds = [0]
    }
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

/** Renders the hook and attaches its ref to an element, as a component does on its first paint. */
function renderWithSentinel() {
  const element = document.createElement('div')
  const hook = renderHook(() => useScrollCollapse())

  hook.result.current.ref(element)
  hook.rerender()

  return hook
}

describe('useScrollCollapse', () => {
  it('starts uncollapsed, so the large title is not hidden before it has been scrolled', () => {
    expect(renderHook(() => useScrollCollapse()).result.current.collapsed).toBe(false)
  })

  it('observes the sentinel the caller placed', () => {
    renderWithSentinel()

    expect(observed).toHaveLength(1)
  })

  it('collapses when the sentinel leaves the viewport', () => {
    const hook = renderWithSentinel()

    fire([{ isIntersecting: false, intersectionRatio: 0, target: observed[0] as Element }])
    hook.rerender()

    expect(hook.result.current.collapsed).toBe(true)
  })

  it('expands again when the sentinel returns', () => {
    const hook = renderWithSentinel()

    fire([{ isIntersecting: false, intersectionRatio: 0, target: observed[0] as Element }])
    hook.rerender()
    fire([{ isIntersecting: true, intersectionRatio: 1, target: observed[0] as Element }])
    hook.rerender()

    expect(hook.result.current.collapsed).toBe(false)
  })

  it('observes nothing until the caller places the ref', () => {
    renderHook(() => useScrollCollapse())

    expect(observed).toHaveLength(0)
  })
})
