/**
 * The instant a page is measured against: when the catalogue was last indexed.
 *
 * Never the moment of rendering. A page is rendered the first time it is asked for and then kept until the next
 * deployment (ADR 0048), so a rule that read the clock would answer by whichever reader came first.
 *
 * `ALTSHELF_NOW` stands in for it, so a screenshot of a fixed catalogue shows the same cards every time. Production
 * means the production deployment and not `NODE_ENV`, which `next start` sets for the end-to-end suite too.
 */
export function now(lastIndexedAt: Date): Date {
  const named = process.env['ALTSHELF_NOW']
  if (named === undefined || named === '' || process.env['VERCEL_ENV'] === 'production') {
    return lastIndexedAt
  }

  const instant = new Date(named)
  if (Number.isNaN(instant.getTime())) {
    throw new TypeError(`ALTSHELF_NOW is not a date: ${named}`)
  }

  return instant
}
