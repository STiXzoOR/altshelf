import { renderToString } from 'react-dom/server'
import { PathParamsContext } from 'next/dist/shared/lib/hooks-client-context.shared-runtime'
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useStore } from '@/hooks/use-store'

/**
 * Which client's apps a reader wants to see, as the browser's half of ADR 0043: the value is the cookie's, and
 * choosing one writes the cookie and asks the server for the page again, because the page's contents are the
 * server's answer for that store.
 */

const refresh = vi.fn()

vi.mock('@/i18n/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/i18n/navigation')>()),
  useRouter: () => ({ refresh })
}))

const forgetPages = vi.fn()

vi.mock('@/modules/shell/kept-pages', () => ({ forgetPages: () => forgetPages(document.cookie) }))

const clearCookie = () => {
  document.cookie = 'altshelf-store=; path=/; max-age=0'
}

afterEach(() => {
  clearCookie()
  refresh.mockClear()
  forgetPages.mockClear()
})

describe('useStore', () => {
  it('defaults to every store', () => {
    expect(renderHook(() => useStore()).result.current[0]).toBe('all')
  })

  it('reads the store the cookie names', () => {
    document.cookie = 'altshelf-store=classic; path=/'
    expect(renderHook(() => useStore()).result.current[0]).toBe('classic')
  })

  it('is the store of the page’s own path in the server’s markup, where there is no cookie to read', () => {
    const Store = () => useStore()[0]
    const at = (params: Record<string, string>) =>
      renderToString(
        <PathParamsContext.Provider value={params}>
          <Store />
        </PathParamsContext.Provider>
      )

    expect(at({ locale: 'en-GB', store: 'pal' })).toBe('pal')
    expect(at({ locale: 'en-GB' })).toBe('all')
  })

  it('writes the cookie and refreshes the page when a store is chosen', () => {
    const hook = renderHook(() => useStore())

    act(() => {
      hook.result.current[1]('sidestore')
    })

    expect(document.cookie).toContain('altshelf-store=sidestore')
    expect(hook.result.current[0]).toBe('sidestore')
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('has the pages kept for offline forgotten, after the cookie is written and before the page is asked for', () => {
    const hook = renderHook(() => useStore())
    act(() => {
      hook.result.current[1]('pal')
    })

    expect(forgetPages).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('altshelf-store=pal'))
    expect(forgetPages.mock.invocationCallOrder[0]).toBeLessThan(refresh.mock.invocationCallOrder[0] ?? 0)
  })
})
