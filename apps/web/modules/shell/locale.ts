/**
 * The one locale this milestone has.
 *
 * `docs/patterns/localisation.md` requires every `Intl` call to name its locale rather than take the runtime's, and
 * the locale normally comes from the awaited route params. There is no `[locale]` segment until milestone 5 (§18),
 * so it comes from here — a named constant rather than an omitted argument, because the two read the same at the
 * call site and only one of them ships a German page with English month names.
 *
 * `en-GB` rather than `en`: the site's copy is British and its dates read "2 September 2026" rather than
 * "September 2, 2026". Milestone 5 replaces this with the request locale.
 */
const LOCALE = 'en-GB'

/** The day a feed said something happened, in words. */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso))
}

/**
 * A download size, in the units a store shows.
 *
 * Megabytes rather than mebibytes, and rounded, because this is the number beside a Get button rather than a
 * figure anyone checks. `Intl` does the unit and the separator so a locale that writes "41 Mo" gets to.
 *
 * Gigabytes above a thousand megabytes. An emulator with its cores bundled is over a gigabyte, and "1,076 MB" is a
 * number a reader has to parse where "1.1 GB" is one they read; no store shows four digits of megabytes, and the
 * reference site did not either.
 */
export function formatSize(bytes: number): string {
  const gigabytes = bytes >= 1_000_000_000

  return new Intl.NumberFormat(LOCALE, {
    style: 'unit',
    unit: gigabytes ? 'gigabyte' : 'megabyte',
    unitDisplay: 'short',
    maximumFractionDigits: gigabytes ? 1 : 0
  }).format(bytes / (gigabytes ? 1_000_000_000 : 1_000_000))
}

/** How many apps a source carries, worded and pluralised. */
export function formatAppCount(count: number): string {
  const plural = new Intl.PluralRules(LOCALE).select(count)
  const number = new Intl.NumberFormat(LOCALE).format(count)
  return plural === 'one' ? `${number} app` : `${number} apps`
}
