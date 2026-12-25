/**
 * `pnpm registry:lint [--fetch] [--only a,b,c] [--json] [--dir <path>]`
 *
 * Not an `altshelf` sub-command, though spec §5.2 first wrote it as one. `@altshelf/cli` is published to npm and
 * this package is private, so a published CLI cannot import the schema, the loader or the lint — bundling it breaks
 * declaration emit and declaring it as a dependency would publish a package npm cannot install. Nothing here is
 * general-purpose anyway: the CLI's other commands build a feed for any maintainer, while this lints AltShelf's own
 * registry.
 *
 * Without `--fetch` it touches no network, which is what lets the pre-commit hook run it on every registry edit.
 *
 * It lives in `@altshelf/indexer` rather than beside the lint it runs, because `--fetch` needs the fetcher and the
 * indexer already reads the registry. Wiring it the other way made `@altshelf/registry` depend on the indexer that
 * depends on it, which Turborepo rejects as a cycle in the build graph.
 */
import { CATEGORY_OVERRIDES } from '@altshelf/registry/category-overrides'
import { EMULATOR_OVERRIDES } from '@altshelf/registry/emulator-overrides'
import { lintRegistry } from '@altshelf/registry/lint'
import { loadRegistry } from '@altshelf/registry/load'
import { checkFeed } from '../src/feed-check.ts'

const argv = process.argv.slice(2)
const has = (name: string): boolean => argv.includes(`--${name}`)
const valueOf = (name: string): string | undefined => {
  const index = argv.indexOf(`--${name}`)
  return index === -1 ? undefined : argv[index + 1]
}

const entries = await loadRegistry(valueOf('dir'))
const only = valueOf('only')
const report = await lintRegistry(entries, {
  overrides: {
    'categories.json': Object.keys(CATEGORY_OVERRIDES),
    'emulators.json': Object.keys(EMULATOR_OVERRIDES)
  },
  ...(has('fetch') ? { fetchFeed: (url: string) => checkFeed(url) } : {}),
  ...(only === undefined ? {} : { only: only.split(',').filter((slug) => slug !== '') })
})

process.stdout.write(has('json') ? `${JSON.stringify(report, null, 2)}\n` : `${report.summary}\n`)

// Non-zero stops the workflow and the hook, which is the point of running it there.
process.exitCode = report.ok ? 0 : 1
