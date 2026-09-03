import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCopy } from '../../src/hooks/use-copy'

/**
 * usehooks-ts ships `useCopyToClipboard`, which returns the copied text and nothing else. What a button needs is
 * the acknowledgement — "Copied" for a moment, then back — so this wraps it with a flag that expires. The reason
 * is written here rather than in a commit message because §8.2 asks for it beside the replacement.
 */

const writeText = vi.fn<(text: string) => Promise<void>>()

beforeEach(() => {
  vi.useFakeTimers()
  writeText.mockReset().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('useCopy', () => {
  it('starts uncopied', () => {
    expect(renderHook(() => useCopy()).result.current.copied).toBe(false)
  })

  it('writes to the clipboard', async () => {
    const hook = renderHook(() => useCopy())

    await act(async () => {
      await hook.result.current.copy('altshelf.app')
    })

    expect(writeText).toHaveBeenCalledWith('altshelf.app')
  })

  it('acknowledges, then forgets', async () => {
    const hook = renderHook(() => useCopy())

    await act(async () => {
      await hook.result.current.copy('altshelf.app')
    })
    expect(hook.result.current.copied).toBe(true)

    await act(async () => {
      vi.advanceTimersByTime(2000)
    })

    expect(hook.result.current.copied).toBe(false)
  })

  it('reports a refusal rather than claiming success', async () => {
    writeText.mockRejectedValue(new Error('denied'))
    const hook = renderHook(() => useCopy())

    await act(async () => {
      await hook.result.current.copy('altshelf.app')
    })

    expect(hook.result.current.copied).toBe(false)
  })

  it('says when there is no clipboard at all', () => {
    vi.stubGlobal('navigator', { ...navigator, clipboard: undefined })

    expect(renderHook(() => useCopy()).result.current.supported).toBe(false)
  })
})
