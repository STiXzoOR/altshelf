import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useShare } from '../../src/hooks/use-share'

/**
 * The Web Share API exists on phones and in Safari and not much else, so the capability check is the load-bearing
 * part: a share button that opens nothing is worse than a share button that was never rendered. A dismissed share
 * sheet rejects with `AbortError`, which is the reader saying no, not a failure to report.
 */

const share = vi.fn<(data: ShareData) => Promise<void>>()

beforeEach(() => {
  share.mockReset().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { ...navigator, share })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useShare', () => {
  it('reports support when the platform has the API', () => {
    expect(renderHook(() => useShare()).result.current.supported).toBe(true)
  })

  it('reports no support when it does not', () => {
    vi.stubGlobal('navigator', { ...navigator, share: undefined })

    expect(renderHook(() => useShare()).result.current.supported).toBe(false)
  })

  it('passes the payload through', async () => {
    const hook = renderHook(() => useShare())

    await act(async () => {
      await hook.result.current.share({ title: 'Delta', url: 'https://altshelf.app' })
    })

    expect(share).toHaveBeenCalledWith({ title: 'Delta', url: 'https://altshelf.app' })
  })

  it('treats a dismissed sheet as a non-event', async () => {
    share.mockRejectedValue(Object.assign(new Error('cancelled'), { name: 'AbortError' }))
    const hook = renderHook(() => useShare())

    await act(async () => {
      await expect(hook.result.current.share({ url: 'https://altshelf.app' })).resolves.toBe(false)
    })
  })

  it('does not call a share that is not there', async () => {
    vi.stubGlobal('navigator', { ...navigator, share: undefined })
    const hook = renderHook(() => useShare())

    await act(async () => {
      await expect(hook.result.current.share({ url: 'https://altshelf.app' })).resolves.toBe(false)
    })
    expect(share).not.toHaveBeenCalled()
  })
})
