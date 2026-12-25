import { renderToString } from 'react-dom/server'
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useOnline } from '@/hooks/use-online'

const connect = (online: boolean) => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(online)
  act(() => {
    window.dispatchEvent(new Event(online ? 'online' : 'offline'))
  })
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useOnline', () => {
  it('follows the offline and online events', () => {
    const hook = renderHook(() => useOnline())
    expect(hook.result.current).toBe(true)

    connect(false)
    expect(hook.result.current).toBe(false)

    connect(true)
    expect(hook.result.current).toBe(true)
  })

  it('is offline from the start on a page opened without a network', () => {
    connect(false)

    expect(renderHook(() => useOnline()).result.current).toBe(false)
  })

  it('is online on the server, whose markup every reader gets', () => {
    connect(false)
    const Page = () => String(useOnline())

    expect(renderToString(<Page />)).toBe('true')
  })
})
