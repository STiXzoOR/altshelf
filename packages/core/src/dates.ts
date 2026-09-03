/**
 * The one place a date coming out of a feed is interpreted.
 *
 * Feeds carry dates in whatever their author's tooling emitted: ISO with up to seven fractional digits (.NET),
 * unpadded months and days, plain `YYYY-MM-DD`, and local times with no zone. This accepts all of those and
 * returns `null` for everything else — never an Invalid Date, and never a throw.
 */

/** `YYYY-M-D`, optionally followed by a time, optional fractional seconds, and an optional zone. */
const SHAPE = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?$/

/**
 * A `Date`, or `null` when the value is not a date this system will trust.
 *
 * A value that only parses by rolling over — `2026-13-45`, `2026-02-30` — is rejected. JavaScript's `Date` happily
 * turns those into a later month, which would put a confidently wrong release date on a page.
 */
export function parseFeedDate(value: unknown): Date | null {
  if (typeof value !== 'string') {
    return null
  }

  const match = SHAPE.exec(value.trim())
  if (match === null) {
    return null
  }

  const [, year, month, day, hour = '00', minute = '00', second = '00', fraction = '', zone] = match

  const pad = (value: string) => value.padStart(2, '0')
  // Date parses at most three fractional digits; .NET routinely emits seven.
  const milliseconds = fraction === '' ? '' : fraction.slice(0, 4)
  const offset = zone ?? 'Z'
  const iso = `${year}-${pad(month!)}-${pad(day!)}T${pad(hour)}:${pad(minute)}:${pad(second)}${milliseconds}${offset}`

  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return null
  }

  // Reject a roll-over: the calendar date that came back must be the one that went in.
  if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() + 1 !== Number(month)) {
    return null
  }
  if (zone === undefined && date.getUTCDate() !== Number(day)) {
    return null
  }

  return date
}
