import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useIsBelowDesktop, useIsMobile, useIsTablet } from '../../src/hooks/use-mobile'

/**
 * The three ranges must not overlap, and the boundaries are the whole point. §8.2 records the reason: a drawer is a
 * phone affordance and an iPad in portrait is 768 px, so the registry's 768 px `useIsMobile` would put a drawer on a
 * tablet.
 *
 * `matchMedia` is stubbed rather than `window.innerWidth`, because the hooks must not read layout during render —
 * §7 forbids it, and a hook that measures the window is a hook that thrashes on resize.
 */

/** Evaluates a `(max-width: Npx)` / `(min-width: Npx)` query, joined by `and`, against a width. */
function matchWidth(query: string, width: number): boolean {
  const clauses = [...query.matchAll(/\((min|max)-width:\s*([\d.]+)px\)/g)]

  return clauses.every(([, bound, value]) => (bound === 'min' ? width >= Number(value) : width <= Number(value)))
}

const at = (width: number) =>
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matchWidth(query, width),
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn()
  }))

describe.each([
  [375, { mobile: true, tablet: false, belowDesktop: true }],
  [639, { mobile: true, tablet: false, belowDesktop: true }],
  [640, { mobile: false, tablet: true, belowDesktop: true }],
  [768, { mobile: false, tablet: true, belowDesktop: true }],
  [1023, { mobile: false, tablet: true, belowDesktop: true }],
  [1024, { mobile: false, tablet: false, belowDesktop: false }]
])('at %ipx', (width, expected) => {
  it('reports exactly one range', () => {
    at(width)

    expect(renderHook(() => useIsMobile()).result.current).toBe(expected.mobile)
    expect(renderHook(() => useIsTablet()).result.current).toBe(expected.tablet)
    expect(renderHook(() => useIsBelowDesktop()).result.current).toBe(expected.belowDesktop)
  })
})

describe('the boundaries', () => {
  it('leaves no gap at a fractional device width', () => {
    at(639.5)

    expect(renderHook(() => useIsMobile()).result.current).toBe(true)
    expect(renderHook(() => useIsTablet()).result.current).toBe(false)
  })

  it('subscribes to the query rather than to resize', () => {
    const addEventListener = vi.fn()
    vi.stubGlobal('matchMedia', (query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener,
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn()
    }))

    renderHook(() => useIsMobile())

    expect(addEventListener).toHaveBeenCalledWith('change', expect.any(Function))
  })
})
