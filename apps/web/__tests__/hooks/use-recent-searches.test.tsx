import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { useRecentSearches } from '@/hooks/use-recent-searches'

const KEY = 'recent-searches'

afterEach(() => {
  localStorage.clear()
})

function remembering(...queries: string[]) {
  const hook = renderHook(() => useRecentSearches())
  for (const query of queries) {
    act(() => hook.result.current.remember(query))
  }
  return hook
}

describe('useRecentSearches', () => {
  it('has the newest first', () => {
    expect(remembering('delta', 'utm').result.current.recent).toEqual(['utm', 'delta'])
  })

  it('keeps one of the same search, whatever its capitals, as it was typed last', () => {
    expect(remembering('delta', 'utm', ' Delta ').result.current.recent).toEqual(['Delta', 'utm'])
  })

  it('lets the seventh push out the oldest', () => {
    expect(remembering('a', 'b', 'c', 'd', 'e', 'f', 'g').result.current.recent).toEqual(['g', 'f', 'e', 'd', 'c', 'b'])
  })

  it('remembers nothing for no words', () => {
    expect(remembering('  ').result.current.recent).toEqual([])
  })

  it('forgets them all, and leaves nothing on the device', () => {
    const hook = remembering('delta')
    act(() => hook.result.current.clear())

    expect(hook.result.current.recent).toEqual([])
    expect(localStorage.getItem(KEY)).not.toContain('delta')
  })

  it('reads what an earlier visit left, and no nonsense', () => {
    remembering('delta')
    expect(renderHook(() => useRecentSearches()).result.current.recent).toEqual(['delta'])

    localStorage.setItem(KEY, '42')
    expect(renderHook(() => useRecentSearches()).result.current.recent).toEqual([])
  })
})
