const DAY = /^\d{4}-\d{2}-\d{2}$/

/** FNV-1a, 32-bit: enough to scatter consecutive days, and the same answer on every machine. */
function hash(text: string): number {
  let value = 0x811c9dc5
  for (const byte of new TextEncoder().encode(text)) {
    value = Math.imul(value ^ byte, 0x01000193)
  }

  return value >>> 0
}

/** One of `items`, chosen by the UTC day (`2026-10-18`) and nothing else, or `undefined` when there are none. */
export function pickDaily<T>(items: readonly T[], day: string): T | undefined {
  if (!DAY.test(day) || Number.isNaN(Date.parse(day))) {
    throw new TypeError(`Not a day: ${day}`)
  }

  return items[hash(day) % items.length]
}
