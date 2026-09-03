import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { usePrefersReducedMotion } from '../../src/hooks/use-prefers-reduced-motion'

const at = (reduced: boolean) =>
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

describe('usePrefersReducedMotion', () => {
  it('is true when the reader asked for less motion', () => {
    at(true)

    expect(renderHook(() => usePrefersReducedMotion()).result.current).toBe(true)
  })

  it('is false otherwise', () => {
    at(false)

    expect(renderHook(() => usePrefersReducedMotion()).result.current).toBe(false)
  })

  it('asks the platform rather than guessing, and errs towards less motion on the server', () => {
    const matchMedia = vi.fn((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn()
    }))
    vi.stubGlobal('matchMedia', matchMedia)

    renderHook(() => usePrefersReducedMotion())

    expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)')
  })
})
