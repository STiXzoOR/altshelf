import { describe, expect, it } from 'vitest'
import { pickDaily } from '@/lib/daily'

/** Today's cards change with the day and hold still within it (redesign spec §7.6). */
const ITEMS = ['a', 'b', 'c', 'd', 'e'] as const

describe('pickDaily', () => {
  it('picks the same item for the same day', () => {
    expect(pickDaily(ITEMS, '2026-10-18')).toBe(pickDaily(ITEMS, '2026-10-18'))
  })

  it('picks at least three different ones of five over thirty consecutive days', () => {
    const days = Array.from({ length: 30 }, (_, index) =>
      new Date(Date.UTC(2026, 9, 18 + index)).toISOString().slice(0, 10)
    )

    expect(new Set(days.map((day) => pickDaily(ITEMS, day))).size).toBeGreaterThanOrEqual(3)
  })

  it('picks nothing from an empty list', () => {
    expect(pickDaily([], '2026-10-18')).toBeUndefined()
  })

  it.each(['', '18-10-2026', '2026-10-18T00:00:00Z', '2026-13-01'])('throws a TypeError for the day "%s"', (day) => {
    expect(() => pickDaily(ITEMS, day)).toThrow(TypeError)
  })
})
