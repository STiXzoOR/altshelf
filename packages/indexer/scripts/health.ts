/**
 * `pnpm indexer:health [--json]`
 *
 * Prints the rows spec §11.3's daily issue will carry. Opening and updating the issue itself is milestone 6, with
 * the rest of the GitHub App work; this is the half that can exist without it.
 */
import { createDb } from '@altshelf/db/client'
import { healthReport } from '../src/health.ts'

const url = process.env['DATABASE_URL']
if (url === undefined || url === '') {
  process.stderr.write('DATABASE_URL is not set\n')
  process.exit(1)
}

const rows = await healthReport(createDb({ url, mode: 'indexer' }), new Date())

if (process.argv.includes('--json')) {
  process.stdout.write(`${JSON.stringify(rows, null, 2)}\n`)
} else if (rows.length === 0) {
  process.stdout.write('No source has been failing long enough to report.\n')
} else {
  process.stdout.write(`${rows.length} source${rows.length === 1 ? '' : 's'} failing for a week or more:\n\n`)
  for (const row of rows) {
    process.stdout.write(`  ${row.slug} — ${row.error ?? 'unknown error'} (suggested: ${row.action})\n`)
  }
}
