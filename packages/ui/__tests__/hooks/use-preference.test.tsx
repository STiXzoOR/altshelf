import { act, render, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { usePreference } from '../../src/hooks/use-preference'
import { useStore } from '../../src/hooks/use-store'

/**
 * `renderHook` reads `hook.result.current` after effects have flushed, so it cannot see the render that matters here.
 * This records every render instead; the first entry is what the server's HTML has to agree with.
 */
function rendersOf<T extends string>(key: string, fallback: T): T[] {
  const seen: T[] = []

  function Probe() {
    seen.push(usePreference(key, fallback)[0])
    return null
  }

  render(<Probe />)
  return seen
}

/**
 * The hydration guarantee is the reason this wrapper exists at all. usehooks-ts reads localStorage during the first
 * render unless told not to, and the server has no localStorage, so a stored value that differs from the fallback
 * makes the first client render disagree with the server's HTML. `initializeWithValue: false` costs one extra
 * render and removes the whole class of mismatch.
 */

afterEach(() => {
  localStorage.clear()
})

describe('usePreference', () => {
  it('returns the fallback on the first render even when a value is stored', () => {
    localStorage.setItem('theme', JSON.stringify('dark'))

    expect(rendersOf('theme', 'light')[0]).toBe('light')
  })

  it('settles on the stored value after mounting', () => {
    localStorage.setItem('theme', JSON.stringify('dark'))

    expect(rendersOf('theme', 'light').at(-1)).toBe('dark')
  })

  it('writes the new value through', () => {
    // The generic is the caller's to widen: `usePreference('theme', 'light')` alone infers the literal, and the
    // setter then accepts only that one value. Declaring the union is how a preference states its own domain.
    const hook = renderHook(() => usePreference<'light' | 'dark'>('theme', 'light'))

    act(() => {
      hook.result.current[1]('dark')
    })

    expect(hook.result.current[0]).toBe('dark')
    expect(localStorage.getItem('theme')).toBe(JSON.stringify('dark'))
  })

  it('falls back when nothing is stored', () => {
    expect(renderHook(() => usePreference('theme', 'light')).result.current[0]).toBe('light')
  })
})

describe('useStore', () => {
  it('defaults to every store', () => {
    expect(renderHook(() => useStore()).result.current[0]).toBe('all')
  })

  it('persists under the store key', () => {
    const hook = renderHook(() => useStore())

    act(() => {
      hook.result.current[1]('sidestore')
    })

    expect(localStorage.getItem('store')).toBe(JSON.stringify('sidestore'))
  })
})
