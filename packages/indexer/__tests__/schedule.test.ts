import { describe, expect, it } from 'vitest'
import { BASE_INTERVAL_MINUTES, MAX_INTERVAL_MINUTES, nextFetchAt } from '../src/schedule.ts'

const now = new Date('2026-09-03T00:00:00Z')
const minutesAfter = (date: Date) => Math.round((date.getTime() - now.getTime()) / 60_000)

describe('nextFetchAt', () => {
  it('puts a healthy source on the base interval, the floor an ad-hoc run is held to', () => {
    expect(minutesAfter(nextFetchAt(now, 0))).toBe(BASE_INTERVAL_MINUTES)
  })

  // A quarter of feeds are offline at any moment (spec §2). Retrying a dead source at full rate spends the run's
  // budget on hosts that will not answer, at the expense of the ones that will.
  it('backs off exponentially as failures accumulate', () => {
    expect(minutesAfter(nextFetchAt(now, 1))).toBe(720)
    expect(minutesAfter(nextFetchAt(now, 2))).toBe(1440)
    expect(minutesAfter(nextFetchAt(now, 3))).toBe(2880)
  })

  // Without a ceiling a source that has been down for a month would next be tried some time next year, and would
  // never be seen to recover.
  it('stops at a weekly ceiling, so a recovered source is noticed', () => {
    expect(minutesAfter(nextFetchAt(now, 10))).toBe(MAX_INTERVAL_MINUTES)
    expect(MAX_INTERVAL_MINUTES).toBe(10_080)
  })

  it('is monotonic, so more failures never means sooner', () => {
    const intervals = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((failures) => minutesAfter(nextFetchAt(now, failures)))
    expect(intervals).toEqual(intervals.toSorted((left, right) => left - right))
  })

  it('treats a nonsense failure count as no failures rather than throwing', () => {
    expect(minutesAfter(nextFetchAt(now, -3))).toBe(BASE_INTERVAL_MINUTES)
  })
})
