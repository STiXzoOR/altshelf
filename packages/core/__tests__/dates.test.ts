import { describe, expect, it } from 'vitest'
import { parseFeedDate } from '../src/dates.ts'

describe('parseFeedDate', () => {
  it.each([
    ['2026-09-02', '2026-09-02T00:00:00.000Z'],
    ['2026-9-2', '2026-09-02T00:00:00.000Z'],
    ['2026-09-02T12:34:56Z', '2026-09-02T12:34:56.000Z'],
    ['2026-09-02T12:34:56.1234567Z', '2026-09-02T12:34:56.123Z'],
    ['2026-09-02T12:34:56+02:00', '2026-09-02T10:34:56.000Z'],
    ['2026-09-02T12:34:56', '2026-09-02T12:34:56.000Z']
  ])('parses %s', (input, expected) => {
    expect(parseFeedDate(input)?.toISOString()).toBe(expected)
  })

  it.each([[''], ['   '], ['not a date'], [null], [undefined], [{}], [Number.NaN], [[]], [false]])(
    'returns null for %s',
    (input) => {
      expect(parseFeedDate(input)).toBeNull()
    }
  )

  // JavaScript's Date accepts "2026-13-45" by rolling over into the next year. A feed date that rolls over is a
  // typo, not a date, and silently accepting it puts a wrong release date on a page.
  it('refuses a date that only parses by rolling over', () => {
    expect(parseFeedDate('2026-13-45')).toBeNull()
    expect(parseFeedDate('2026-02-30')).toBeNull()
  })

  it('never throws, whatever it is handed', () => {
    for (const input of [Symbol('x'), () => {}, new Map(), 0, -1]) {
      expect(() => parseFeedDate(input)).not.toThrow()
    }
  })
})
