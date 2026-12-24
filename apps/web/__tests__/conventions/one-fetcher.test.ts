import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'

const root = join(import.meta.dirname, '../../../..')

/**
 * The one file allowed to open a socket to a source, per spec §12 and `packages/indexer/AGENTS.md`.
 *
 * The URLs in the registry come from strangers — submissions, a crawler and third-party directories — so every
 * request to one has to pass the same refusals: HTTPS only, DNS resolved and checked before connecting, five
 * redirects each re-checked, a 16 MB cap and a 15 second timeout. A second fetcher anywhere is a second place those
 * rules would have to be re-implemented, and the copy that gets them wrong is the one nobody reviewed.
 */
const THE_FETCHER = 'packages/indexer/src/fetcher.ts'

/**
 * Files that call `fetch` against this site's own API, never a source.
 *
 * The results and the suggestions ask `/api/v1/search`, a row's Get asks `/api/v1` for the app or the source it is for,
 * a desktop's Version History asks `/api/versions` for the list in its dialog, and a share card asks `/_next/image` for
 * its icons, which is how it reaches a publisher's file by the image route's rules and not its own. `/share` asks
 * `/api/source-ids` for every source there is, and never for the address it was given. All are paths on our origin, and
 * the rule this test holds is about sockets to strangers. Each one is checked below to fetch a path and
 * never a URL.
 */
const SAME_ORIGIN_FETCHERS = [
  'apps/web/modules/hub/ask-search.ts',
  'apps/web/modules/hub/og-icons.ts',
  'apps/web/modules/share/shared-link.tsx',
  'apps/web/modules/storefront/get-target.ts',
  'apps/web/modules/storefront/version-history.tsx'
]

/** Where product code lives. Tests, scripts and fixtures are not shipped and are not covered. */
const TREES = [
  'packages/core/src',
  'packages/cli/src',
  'packages/db/src',
  'packages/indexer/src',
  'packages/registry/src',
  'packages/ui/src',
  'apps/web/app',
  'apps/web/actions',
  'apps/web/lib',
  'apps/web/components',
  'apps/web/hooks',
  'apps/web/modules'
]

interface SourceFile {
  path: string
  body: string
}

function walk(dir: string): string[] {
  let entries
  try {
    entries = readdirSync(dir, { withFileTypes: true })
  } catch {
    return []
  }
  return entries.flatMap((entry) => {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) {
      return walk(full)
    }
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : []
  })
}

const sourceFiles = (): SourceFile[] =>
  TREES.flatMap((tree) => walk(join(root, tree))).map((path) => ({
    path: relative(root, path),
    body: readFileSync(path, 'utf8')
  }))

/**
 * A call to the global `fetch`, rather than one reached through a seam.
 *
 * `io.fetch(...)`, `deps.fetch(...)` and `options.fetch(...)` are the injected kind: a test substitutes them and
 * nothing opens a socket. `typeof globalThis.fetch` is a type annotation, not a call.
 */
const callsGlobalFetch = (body: string): boolean =>
  body
    .split('\n')
    .filter((line) => !line.trimStart().startsWith('*') && !line.trimStart().startsWith('//'))
    .some((line) => /(^|[^.\w])fetch\s*\(/.test(line))

describe('only the indexer opens a socket to a source', () => {
  it('has exactly one file that calls the global fetch', () => {
    const offenders = sourceFiles()
      .filter((file) => callsGlobalFetch(file.body))
      .map((file) => file.path)

    expect(offenders.toSorted()).toEqual([THE_FETCHER, ...SAME_ORIGIN_FETCHERS].toSorted())
  })

  it('has exactly one file that resolves DNS', () => {
    const offenders = sourceFiles()
      .filter((file) => file.body.includes('node:dns'))
      .map((file) => file.path)

    expect(offenders).toEqual([THE_FETCHER])
  })

  it('has every same-origin fetcher fetching a path, never a URL', () => {
    for (const path of SAME_ORIGIN_FETCHERS) {
      const lines = readFileSync(join(root, path), 'utf8')
        .split('\n')
        .filter((line) => /(^|[^.\w])fetch\s*\(/.test(line))
      expect(lines.length, path).toBeGreaterThan(0)
      for (const line of lines) {
        expect(line, path).not.toContain('://')
      }
    }
  })

  // The fetcher is only worth having if it still carries the rules. A refusal quietly deleted would leave every
  // caller looking correct while the guarantee was gone.
  it('still applies every refusal spec section 12 requires', () => {
    const fetcher = readFileSync(join(root, THE_FETCHER), 'utf8')
    for (const rule of ['not-https', 'refused-address', 'too-many-redirects', 'too-large', 'timeout']) {
      expect(fetcher, rule).toContain(rule)
    }
    expect(fetcher, 'the address guard').toContain('assertPublicAddress')
    expect(fetcher, 'the fixed User-Agent').toContain('AltShelf/')
  })
})
