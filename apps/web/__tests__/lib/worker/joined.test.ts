import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { joined } from '@/lib/worker/joined'

beforeEach(() => {
  vi.useFakeTimers()
})
afterEach(() => {
  vi.useRealTimers()
})

it('does one piece of work for all who ask while it is done, and another for the next', async () => {
  const work = vi.fn(async () => 'done')
  const once = joined<string>({ milliseconds: 1000, late: 'late' })

  expect(await Promise.all([once('a', work), once('a', work), once('b', work)])).toEqual(['done', 'done', 'done'])
  expect(work).toHaveBeenCalledTimes(2)
  await once('a', work)
  expect(work).toHaveBeenCalledTimes(3)
})

it('gives up work that does not end, so that the next to ask begins anew', async () => {
  const once = joined<string>({ milliseconds: 1000, late: 'late' })
  const first = once('a', () => new Promise(() => {}))
  await vi.advanceTimersByTimeAsync(1000)

  expect(await first).toBe('late')
  expect(await once('a', async () => 'done')).toBe('done')
})

it('leaves nothing behind work that failed', async () => {
  const once = joined<string>({ milliseconds: 1000, late: 'late' })
  await expect(once('a', async () => await Promise.reject(new Error('no')))).rejects.toThrow('no')

  expect(await once('a', async () => 'done')).toBe('done')
  expect(vi.getTimerCount()).toBe(0)
})
