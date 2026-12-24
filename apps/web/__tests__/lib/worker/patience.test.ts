import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { isAnsweredLate } from '@/lib/worker/patience'

const late = (answer: Promise<unknown>, isKept: () => Promise<boolean>) =>
  isAnsweredLate(answer, { milliseconds: 3000, isKept })

const never = new Promise<never>(() => {})

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('a request of the router', () => {
  it('that is answered in time leaves no timer behind, and nothing is looked up', async () => {
    const isKept = vi.fn(async () => true)

    expect(await late(Promise.resolve(), isKept)).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
    await vi.advanceTimersByTimeAsync(3000)
    expect(isKept).not.toHaveBeenCalled()
  })

  it('that fails says so at once, and leaves no timer either', async () => {
    await expect(late(Promise.reject(new TypeError('Failed to fetch')), async () => true)).rejects.toThrow(TypeError)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('that is not answered is given up after three seconds, if the page is kept', async () => {
    const outcome = late(never, async () => true)
    await vi.advanceTimersByTimeAsync(3000)

    expect(await outcome).toBe(true)
  })

  it('is worth any wait where the page is not kept', async () => {
    let answer = () => {}
    const slow = new Promise<void>((resolve) => {
      answer = resolve
    })
    const outcome = late(slow, async () => false)
    await vi.advanceTimersByTimeAsync(9000)
    answer()

    expect(await outcome).toBe(false)
  })
})
