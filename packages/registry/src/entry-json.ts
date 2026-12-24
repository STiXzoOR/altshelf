/**
 * A registry entry as the bytes the folder keeps.
 *
 * The App commits entry files straight to a branch, with no pre-commit hook in front of it, so whatever it writes
 * has to already be what `oxfmt` would leave: two-space indentation, a short array of primitives on one line, a
 * trailing newline. `JSON.stringify` alone breaks every array onto its own lines, and the first pull request the
 * App opened would fail the format check before a reviewer saw it. `entry-json.test.ts` holds this against every
 * file in the folder, so the two cannot drift without a test saying so.
 */

/** The formatter's print width. A collapsed array wider than this stays on its own lines, as the folder shows. */
const PRINT_WIDTH = 120

/**
 * Joins the lines of an array of primitives back onto one line when the result fits the print width.
 *
 * The match is exact about its shape — an opening bracket at the end of a line, indented primitive items, a closing
 * bracket on its own line — so an array of objects, which the formatter keeps expanded, is never touched. The width
 * is measured with the trailing comma, since that is what the formatter measures.
 */
function collapseShortArrays(json: string): string {
  return json.replaceAll(
    /^(\s*)("[^"\n]*": )?\[\n((?:\s+[^\n[\]{}]+,?\n)+)(\s*)\]/gm,
    (whole: string, indent: string, key: string | undefined, items: string) => {
      const values = items
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line !== '')
        .map((line) => line.replace(/,$/, ''))
      const oneLine = `${indent}${key ?? ''}[${values.join(', ')}]`
      return `${oneLine},`.length <= PRINT_WIDTH ? oneLine : whole
    }
  )
}

export function entryJson(entry: Record<string, unknown>): string {
  const expanded = JSON.stringify(entry, null, 2)
  const collapsed = collapseShortArrays(expanded.replaceAll('[]', '[]'))
  return `${collapsed}\n`
}
