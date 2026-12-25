import type { createFormatter } from 'next-intl'

/** The formatter `useFormatter` and `getFormatter` both hand back. */
export type Formatter = ReturnType<typeof createFormatter>

/**
 * A download size, in the units a store shows.
 *
 * Megabytes rather than mebibytes, and rounded, because this is the number beside a Get button rather than a
 * figure anyone checks. The format itself is `i18n/formats.ts`, so a locale that writes "41 Mo" gets to; the
 * choice between the two units is here, because it is a judgement about readability.
 *
 * Gigabytes above a thousand megabytes. An emulator with its cores bundled is over a gigabyte, and "1,076 MB" is
 * a number a reader has to parse where "1.1 GB" is one they read; no store shows four digits of megabytes.
 *
 * Kilobytes where a megabyte would round to none: a web app's shortcut is that small, and "0 MB" says it is nothing.
 */
export function formatSize(formatter: Formatter, bytes: number): string {
  if (bytes < 999_500) {
    return formatter.number(Math.max(1, bytes / 1000), 'sizeSmall')
  }
  const isLarge = bytes >= 1_000_000_000

  return formatter.number(bytes / (isLarge ? 1_000_000_000 : 1_000_000), isLarge ? 'sizeLarge' : 'size')
}

interface SizeParts {
  figure: string
  unit?: string | undefined
}

/**
 * A worded size as its figure and its unit, for a place that puts one over the other. The unit follows the last space,
 * because French has one inside a figure too: "1 234,5 Go".
 */
export function splitSize(size: string): SizeParts {
  const parts = /^(.*)\s(\S+)$/u.exec(size)

  return { figure: parts?.[1] ?? size, unit: parts?.[2] }
}
