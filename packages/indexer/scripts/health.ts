/**
 * `pnpm indexer:health [--json] [--issue]`
 *
 * Prints the rows spec §11.3's daily issue carries, then the flags the snapshot gives evidence for (redesign spec
 * §7.8). With `--issue` it opens, updates or closes one issue for each as the App — which is what `health.yml` runs.
 * Without the flag it only reads, so a maintainer can look before anything is written. `--json` prints the health
 * rows alone. Nothing here writes to the registry: a suggested flag is applied by a reviewer's pull request (ADR 0001).
 */
import { sources } from '@altshelf/db/repository/sources'
import { openSnapshot } from '@altshelf/db/snapshot/open'
import { knownAppStoreFacts } from '@altshelf/db/write/app-store-facts'
import { syncFlagIssue } from '../src/flag-issue.ts'
import { suggestFlags } from '../src/flag-suggestions.ts'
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
const db = openSnapshot(required('ALTSHELF_SNAPSHOT'), { readOnly: true })
const rows = await healthReport(db, now)
const suggestions = suggestFlags({
  sources: await sources.forFlagReview(db),
  appStoreFacts: await knownAppStoreFacts(db)
})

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

if (!process.argv.includes('--json')) {
  process.stdout.write(`\n${suggestions.length} flag${suggestions.length === 1 ? '' : 's'} to review\n`)
  for (const suggestion of suggestions) {
    process.stdout.write(`  ${suggestion.slug} — ${suggestion.flag}: ${suggestion.evidence}\n`)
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
  await syncFlagIssue(client, suggestions, now)
  process.stdout.write(suggestions.length === 0 ? 'Flag issue closed if it was open.\n' : 'Flag issue updated.\n')
}
