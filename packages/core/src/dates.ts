/**
 * The one place a date coming out of a feed is interpreted.
 *
 * Feeds carry dates in whatever their author's tooling emitted: ISO with up to seven fractional digits (.NET),
 * unpadded months and days, plain `YYYY-MM-DD`, and local times with no zone. Day.js in strict mode reads all of
 * those against an explicit list of accepted shapes and refuses everything else, including the dates that only
 * parse by rolling over - `2026-13-45` becomes February 2027 under a permissive parser, which would put a
 * confidently wrong release date on a page.
 *
 * **Parsing lives here; display formatting does not.** The app formats dates through `next-intl`, which wraps
 * `Intl.DateTimeFormat` and already knows the request's locale. Shipping Day.js locale files as well would put a
 * second localisation system, and its data, into a bundle that already has one.
 */
import dayjs from 'dayjs'
import customParseFormat from 'dayjs/plugin/customParseFormat.js'
import utc from 'dayjs/plugin/utc.js'
import * as z from 'zod'

dayjs.extend(customParseFormat)
dayjs.extend(utc)

/**
 * A full ISO 8601 instant, with or without an offset.
 *
 * zod owns this half because it validates the calendar as well as the shape: `2026-13-45` and `2026-02-30` are
 * both refused, where a permissive parser rolls them forward into a confidently wrong release date.
 */
const isoInstant = z.iso.datetime({ offset: true, local: true })

/**
 * The looser shapes the corpus actually contains, most specific first.
 *
 * Day.js owns this half. In strict mode it requires an exact match against one of these, so a value that is merely
 * close to a date is rejected rather than coerced into something plausible.
 */
const ACCEPTED = ['YYYY-MM-DD HH:mm:ss', 'YYYY-MM-DD', 'YYYY-M-D']

/** .NET emits up to seven fractional digits; Day.js takes three. */
const trimFraction = (value: string): string => value.replace(/(\.\d{3})\d+/, '$1')

/**
 * A `Date`, or `null` when the value is not a date this system will trust.
 *
 * Never throws, and never returns an Invalid Date.
 */
export function parseFeedDate(value: unknown): Date | null {
  if (typeof value !== 'string') {
    return null
  }

  const text = trimFraction(value.trim())
  if (text === '') {
    return null
  }

  // An instant that carries its own offset is read as written; one without is read as UTC, because a feed with no
  // offset is describing a release date rather than a local wall-clock time.
  if (isoInstant.safeParse(text).success) {
    const zoned = /(Z|[+-]\d{2}:?\d{2})$/.test(text)
    return (zoned ? dayjs(text) : dayjs.utc(text)).toDate()
  }

  for (const format of ACCEPTED) {
    const parsed = dayjs.utc(text, format, true)
    if (parsed.isValid()) {
      return parsed.toDate()
    }
  }

  return null
}

/** The canonical string form: a full ISO instant in UTC, which is what the schemas require. */
export function toIsoInstant(date: Date): string {
  return dayjs(date).toISOString()
}

/**
 * Parses and canonicalises in one step, for the normaliser.
 *
 * Returns `null` rather than a fallback: a date that cannot be read is missing, and inventing one would put a
 * release on the wrong day rather than admitting it is unknown.
 */
export function normalizeFeedDate(value: unknown): string | null {
  const parsed = parseFeedDate(value)
  return parsed === null ? null : toIsoInstant(parsed)
}
