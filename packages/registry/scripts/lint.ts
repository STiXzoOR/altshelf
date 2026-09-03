/**
 * `pnpm registry:lint [--fetch] [--json] [--dir <path>]`
 *
 * Not an `altshelf` sub-command, though spec §5.2 first wrote it as one. `@altshelf/cli` is published to npm and
 * this package is private, so a published CLI cannot import the schema, the loader or the lint — bundling it breaks
 * declaration emit and declaring it as a dependency would publish a package npm cannot install. Nothing here is
 * general-purpose anyway: the CLI's other commands build a feed for any maintainer, while this lints AltShelf's own
 * registry.
 *
 * Without `--fetch` it touches no network, which is what lets the pre-commit hook run it on every registry edit.
 */
import { checkFeed } from '@altshelf/indexer/feed-check'
import { lintRegistry } from '../src/lint.ts'
import { loadRegistry } from '../src/load.ts'

const argv = process.argv.slice(2)
const has = (name: string): boolean => argv.includes(`--${name}`)
const valueOf = (name: string): string | undefined => {
  const index = argv.indexOf(`--${name}`)
  return index === -1 ? undefined : argv[index + 1]
}

const entries = await loadRegistry(valueOf('dir'))
const report = await lintRegistry(entries, has('fetch') ? { fetchFeed: (url: string) => checkFeed(url) } : {})

process.stdout.write(has('json') ? `${JSON.stringify(report, null, 2)}\n` : `${report.summary}\n`)

// Non-zero stops the workflow and the hook, which is the point of running it there.
process.exitCode = report.ok ? 0 : 1
