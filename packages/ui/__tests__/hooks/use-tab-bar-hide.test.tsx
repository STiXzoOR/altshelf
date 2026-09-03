import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useTabBarHide } from '../../src/hooks/use-tab-bar-hide'

/**
 * The tab bar gets out of the way when the reader is going down a long list and comes back the moment they turn
 * round. Under `prefers-reduced-motion` it never moves at all: a control that appears and disappears is motion,
 * and §8.2 treats the preference as binding rather than decorative.
 */

const scrollTo = (y: number) => {
  act(() => {
    window.scrollY = y
    window.dispatchEvent(new Event('scroll'))
  })
}

const withReducedMotion = (reduced: boolean) =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('reduce') && reduced,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn()
  }))

beforeEach(() => {
  withReducedMotion(false)
  window.scrollY = 0
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useTabBarHide', () => {
  it('starts visible', () => {
    expect(renderHook(() => useTabBarHide()).result.current).toBe(false)
  })

  it('stays visible while the reader is still near the top', () => {
    const hook = renderHook(() => useTabBarHide())

    scrollTo(60)

    expect(hook.result.current).toBe(false)
  })

  it('hides on the way down once past the threshold', () => {
    const hook = renderHook(() => useTabBarHide())

    scrollTo(200)

    expect(hook.result.current).toBe(true)
  })

  it('comes back on the way up', () => {
    const hook = renderHook(() => useTabBarHide())

    scrollTo(200)
    scrollTo(140)

    expect(hook.result.current).toBe(false)
  })

  it('never hides under prefers-reduced-motion', () => {
    withReducedMotion(true)
    const hook = renderHook(() => useTabBarHide())

    scrollTo(400)

    expect(hook.result.current).toBe(false)
  })

  it('stops listening on unmount', () => {
    const removeEventListener = vi.spyOn(window, 'removeEventListener')

    renderHook(() => useTabBarHide()).unmount()

    expect(removeEventListener).toHaveBeenCalledWith('scroll', expect.any(Function))
  })
})
