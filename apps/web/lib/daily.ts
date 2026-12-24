const DAY = /^\d{4}-\d{2}-\d{2}$/
const MILLISECONDS = 86_400_000

/** How many days after 1 January 1970 a UTC day (`2026-10-18`) is. */
function numberOf(day: string): number {
  const time = DAY.test(day) ? Date.parse(day) : Number.NaN
  if (Number.isNaN(time)) {
    throw new TypeError(`Not a day: ${day}`)
  }

  return time / MILLISECONDS
}

/**
 * One of `items`, whose turn it is on the day, or `undefined` when there are none.
 *
 * They take turns, so none is picked two days running while there are two. That holds only over an order that stays put:
 * in a list with the newest first, one new item moves the rest along with the day.
 */
export function pickDaily<T>(items: readonly T[], day: string): T | undefined {
  return items[numberOf(day) % items.length]
}

/**
 * The day's turn over `items`, or the one two turns on when the day's is taken, which among four or more is neither the
 * day before's nor the day after's. With two it is the other one, and with more taken it is the next that is not.
 */
export function pickDailyApart<T>(items: readonly T[], day: string, isTaken: (item: T) => boolean): T | undefined {
  const number = numberOf(day)
  return [0, 2, 1, ...items.keys()]
    .map((step) => items[(number + step) % items.length])
    .find((item) => item !== undefined && !isTaken(item))
}
