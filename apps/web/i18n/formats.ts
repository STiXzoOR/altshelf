import type { Formats } from 'next-intl'

/**
 * The formats, declared once, so 'short' means one thing on every page rather than being re-specified at each
 * call site. §18.3.
 *
 * Their own module rather than a literal inside `getRequestConfig` because the tests build a translator over the
 * same formats: a test that formatted a date through different options would prove nothing about the page.
 */
export const FORMATS = {
  dateTime: {
    short: { day: 'numeric', month: 'long', year: 'numeric' },
    // The same date where it stands under a figure, in a column that is narrow on a phone.
    brief: { day: 'numeric', month: 'short', year: 'numeric' },
    /** Today's own day, over its title. */
    day: { weekday: 'long', day: 'numeric', month: 'long' }
  },
  number: {
    // A download size beside a Get button, not a figure anyone checks. `size` is what `formatSize` reaches for
    // below a gigabyte and `sizeLarge` above it; the choice between them is in `i18n/size.ts`, because it is a
    // judgement about readability rather than a format.
    sizeSmall: { style: 'unit', unit: 'kilobyte', unitDisplay: 'short', maximumFractionDigits: 0 },
    size: { style: 'unit', unit: 'megabyte', unitDisplay: 'short', maximumFractionDigits: 0 },
    sizeLarge: { style: 'unit', unit: 'gigabyte', unitDisplay: 'short', maximumFractionDigits: 1 },
    compact: { notation: 'compact' }
  },
  list: {
    // Names in a table, which are no sentence. A language that wants an "and" before the last still gets it.
    row: { type: 'unit', style: 'short' }
  }
} satisfies Formats
