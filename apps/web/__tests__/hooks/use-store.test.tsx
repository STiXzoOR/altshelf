import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useStore } from '@/hooks/use-store'

/**
 * Which client's apps a reader wants to see. It is `usePreference` underneath, so the hydration guarantee is
 * tested there; what matters here is the default and the key, because both are read by the boot script in the
 * root shell before React runs.
 */

afterEach(() => {
  localStorage.clear()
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
