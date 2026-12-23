import { describe, expect, it } from 'vitest'
import { pickDaily, pickDailyApart } from '@/lib/daily'

/** Today's cards change with the day and hold still within it (redesign spec §7.6). */
const ITEMS = ['a', 'b', 'c', 'd', 'e'] as const

const daysFrom = (first: number, count: number): string[] =>
  Array.from({ length: count }, (_, index) => new Date(Date.UTC(2026, 9, first + index)).toISOString().slice(0, 10))

/** The days whose pick is the one the day before had. */
const repeats = (picks: readonly unknown[]): number =>
  picks.filter((pick, index) => index > 0 && pick === picks[index - 1]).length

describe('pickDaily', () => {
  it('picks the same item for the same day', () => {
    expect(pickDaily(ITEMS, '2026-10-18')).toBe(pickDaily(ITEMS, '2026-10-18'))
  })

  it('picks at least three different ones of five over thirty consecutive days', () => {
    expect(new Set(daysFrom(18, 30).map((day) => pickDaily(ITEMS, day))).size).toBeGreaterThanOrEqual(3)
  })

  it('gives no two days running the same item when there are two', () => {
    expect(repeats(daysFrom(1, 60).map((day) => pickDaily(['a', 'b'], day)))).toBe(0)
  })

  it('picks nothing from an empty list', () => {
    expect(pickDaily([], '2026-10-18')).toBeUndefined()
  })

  it.each(['', '18-10-2026', '2026-10-18T00:00:00Z', '2026-13-01'])('throws a TypeError for the day "%s"', (day) => {
    expect(() => pickDaily(ITEMS, day)).toThrow(TypeError)
  })
})

describe('pickDailyApart', () => {
  const same = (item: string, other: string) => item === other
  const over = (items: readonly string[], others: readonly string[]) =>
    daysFrom(1, 60).map((day) => ({ pick: pickDailyApart(items, others, day, same), other: pickDaily(others, day) }))

  // Leaving out the day's other card moves every item after it down by one, so a plain turn can land where it was.
  it.each([
    ['the other card goes round the same items', ['a', 'b', 'c'], ['a', 'b', 'c']],
    ['the other card never changes', ['a', 'b', 'c'], ['a']],
    ['the other card goes round more', ['a', 'b', 'c', 'd'], ['a', 'c', 'x', 'y', 'z']]
  ])('never gives the other card’s item, nor yesterday’s, when %s', (_, items, others) => {
    const days = over(items, others)

    expect(days.filter((day) => day.pick === undefined || day.pick === day.other)).toEqual([])
    expect(repeats(days.map((day) => day.pick))).toBe(0)
  })

  it('gives the only one left, and nothing when none is', () => {
    expect(new Set(over(['a', 'b'], ['a']).map((day) => day.pick))).toEqual(new Set(['b']))
    expect(pickDailyApart(['a'], ['a'], '2026-10-18', same)).toBeUndefined()
    expect(pickDailyApart(['a'], [], '2026-10-18', same)).toBe('a')
  })
})
