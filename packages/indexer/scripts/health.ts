/**
 * `pnpm indexer:health [--json] [--issue]`
 *
 * Prints the rows spec §11.3's daily issue carries, and with `--issue` opens, updates or closes that issue as the
 * App — which is what `health.yml` runs. Without the flag it only reads, so a maintainer can look before anything
 * is written.
 */
import { openSnapshot } from '@altshelf/db/snapshot/open'
import { appClient } from '../src/github-app.ts'
import { healthReport } from '../src/health.ts'
import { syncHealthIssue } from '../src/health-issue.ts'

function required(name: string): string {
  const value = process.env[name]
  if (value === undefined || value === '') {
    process.stderr.write(`${name} is not set\n`)
    process.exit(1)
  }
  return value
}

const now = new Date()
const rows = await healthReport(openSnapshot(required('ALTSHELF_SNAPSHOT'), { readOnly: true }), now)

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

if (process.argv.includes('--issue')) {
  const client = appClient({
    appId: required('GITHUB_APP_ID'),
    privateKey: required('GITHUB_APP_PRIVATE_KEY'),
    installationId: required('GITHUB_APP_INSTALLATION_ID')
  })
  await syncHealthIssue(client, rows, now)
  process.stdout.write(rows.length === 0 ? 'Health issue closed if it was open.\n' : 'Health issue updated.\n')
}
