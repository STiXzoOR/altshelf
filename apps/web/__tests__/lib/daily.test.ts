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
  const over = (items: readonly string[], takenOn: (day: string) => string | undefined) =>
    daysFrom(1, 60).map((day) => ({
      taken: takenOn(day),
      pick: pickDailyApart(items, day, (item) => item === takenOn(day))
    }))

  // Four is the fewest that leaves room for the taken one, the day before's and the day after's.
  it('gives four items a turn without the taken one or yesterday’s', () => {
    const items = ['a', 'b', 'c', 'd']
    const takers = [
      () => 'a',
      (day: string) => pickDaily(items, day),
      (day: string) => pickDaily(['b', 'd', 'elsewhere'], day)
    ]

    for (const takenOn of takers) {
      const days = over(items, takenOn)
      expect(days.filter((day) => day.pick === undefined || day.pick === day.taken)).toEqual([])
      expect(repeats(days.map((day) => day.pick))).toBe(0)
    }
  })

  it('never gives the taken one of two or of three', () => {
    for (const items of [
      ['a', 'b'],
      ['a', 'b', 'c']
    ]) {
      for (const taken of items) {
        const days = over(items, () => taken)
        expect(days.filter((day) => day.pick === undefined || day.pick === taken)).toEqual([])
      }
    }
  })

  it('finds the ones that are left when most are taken', () => {
    const items = ['a', 'b', 'c', 'd', 'e', 'f']
    for (const free of items) {
      const days = Array.from({ length: 6 }, (_, index) =>
        pickDailyApart(items, `2026-10-${18 + index}`, (item) => item !== free)
      )
      expect(days).toEqual(items.map(() => free))
    }
  })

  it('gives the only one, and nothing when it is taken or there is none', () => {
    expect(pickDailyApart(['a'], '2026-10-18', () => false)).toBe('a')
    expect(pickDailyApart(['a'], '2026-10-18', () => true)).toBeUndefined()
    expect(pickDailyApart([], '2026-10-18', () => false)).toBeUndefined()
  })
})
