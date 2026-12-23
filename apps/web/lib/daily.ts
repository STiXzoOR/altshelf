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
 * The same, beside another card that `pickDaily` picks from `others`: never an item that clashes with the other card's,
 * and never the one the day before had while two are left.
 *
 * What a day may have depends on what the day before had, so the days are walked from the first.
 */
export function pickDailyApart<T, Other>(
  items: readonly T[],
  others: readonly Other[],
  day: string,
  clashes: (item: T, other: Other) => boolean
): T | undefined {
  const today = numberOf(day)
  let pick: T | undefined
  for (let number = 0; number <= today; number += 1) {
    const other = others[number % others.length]
    const yesterday = pick
    const turn = number % items.length
    const free = [...items.slice(turn), ...items.slice(0, turn)].filter(
      (item) => other === undefined || !clashes(item, other)
    )
    pick = free.find((item) => item !== yesterday) ?? free[0]
  }

  return pick
}
