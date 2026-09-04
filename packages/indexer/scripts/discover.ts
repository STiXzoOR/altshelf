/**
 * `pnpm discover [--dry-run] [--json]`
 *
 * The discovery crawler of spec §11, run weekly by `discover.yml` and by hand. It reads the registry folder and
 * the declined list from this checkout, authenticates as the App from the environment, and opens or amends one
 * pull request — or, with `--dry-run`, prints what it would have proposed and opens nothing. ADR 0039 is why this
 * is a workspace script rather than a CLI command.
 */
import { loadDeclined } from '@altshelf/registry/declined'
import { loadRegistry } from '@altshelf/registry/load'
import { blockedUpstream, INPUTS } from '../src/discover/inputs.ts'
import { runDiscovery } from '../src/discover/run.ts'
import { fetchFeed } from '../src/fetcher.ts'
import { appClient } from '../src/github-app.ts'

const dryRun = process.argv.includes('--dry-run')
const json = process.argv.includes('--json')

function required(name: string): string {
  const value = process.env[name]
  if (value === undefined || value === '') {
    process.stderr.write(`${name} is not set\n`)
    process.exit(1)
  }
  return value
}

const github = appClient({
  appId: required('GITHUB_APP_ID'),
  privateKey: required('GITHUB_APP_PRIVATE_KEY'),
  installationId: required('GITHUB_APP_INSTALLATION_ID')
})

const fetchWithHeaders = (url: string, headers?: Record<string, string>) =>
  fetchFeed(url, headers === undefined ? {} : { headers })

const report = await runDiscovery({
  inputs: INPUTS,
  registry: await loadRegistry(),
  declined: await loadDeclined(),
  github,
  fetchFeed: fetchWithHeaders,
  blockedUpstream: async () =>
    blockedUpstream({ fetchFeed: fetchWithHeaders, githubToken: await github.installationToken() }),
  now: () => new Date(),
  dryRun,
  log: (line) => process.stderr.write(`${line}\n`)
})

if (json) {
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`)
} else {
  const count = (label: string, length: number) => `${length} ${label}${length === 1 ? '' : 's'}`
  process.stdout.write(
    [
      `${count('proposed source', report.proposed.length)}${dryRun ? ' (dry run)' : ''}`,
      ...report.proposed.map(
        (source) => `  + ${source.slug} — ${source.url} (${source.appCount} apps, ${source.kind})`
      ),
      count('unreachable candidate', report.unreachable.length),
      ...report.unreachable.map((entry) => `  ! ${entry.url} — ${entry.reason}`),
      count('origin update', report.originUpdates.length),
      ...report.originUpdates.map((entry) => `  ~ ${entry.slug}: ${entry.origins.join(', ')}`),
      count('upstream block', report.blocked.length),
      ...report.blocked.map((entry) => `  x ${entry.slug} — ${entry.reason}`),
      report.pullRequest === null
        ? 'no pull request opened'
        : `pull request #${report.pullRequest.number}: ${report.pullRequest.url}`
    ].join('\n') + '\n'
  )
}
