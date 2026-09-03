/**
 * How the CLI prints things.
 *
 * The output is parsed: the registry workflow posts `formatDiagnostics` into a pull request comment, and the STiX
 * workflows read exit codes. Changing the shape of a line means changing whatever reads it, so the shape is tested.
 */
import type { Diagnostic } from '@altshelf/core/validate'

const MARK = { error: 'x', warning: '!' } as const

/** One block per diagnostic, then a count. Errors first, because that is what a reader acts on. */
export function formatDiagnostics(diagnostics: readonly Diagnostic[]): string {
  const errors = diagnostics.filter((diagnostic) => diagnostic.severity === 'error')
  const warnings = diagnostics.filter((diagnostic) => diagnostic.severity === 'warning')

  const lines = [...errors, ...warnings].flatMap((diagnostic) => [
    `${MARK[diagnostic.severity]} ${diagnostic.code} ${diagnostic.path}`,
    `    ${diagnostic.message}`
  ])

  lines.push(
    `${errors.length} error${errors.length === 1 ? '' : 's'}, ${warnings.length} warning${warnings.length === 1 ? '' : 's'}`
  )
  return `${lines.join('\n')}\n`
}

/** A plain two-column table, so a terminal and a pull request comment both read it. */
export function formatTable(rows: readonly (readonly string[])[]): string {
  if (rows.length === 0) {
    return ''
  }

  const widths = rows[0]!.map((_, column) => Math.max(...rows.map((row) => (row[column] ?? '').length)))

  return `${rows
    .map((row) =>
      row
        .map((cell, column) => cell.padEnd(column === row.length - 1 ? 0 : widths[column]!))
        .join('  ')
        .trimEnd()
    )
    .join('\n')}\n`
}

/** Bytes as something a person reads, for sizes shown next to a download. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return '-'
  }
  const units = ['B', 'KB', 'MB', 'GB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${unit === 0 ? value : value.toFixed(1)} ${units[unit]}`
}
