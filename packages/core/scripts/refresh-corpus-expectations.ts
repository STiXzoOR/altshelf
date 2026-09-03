/**
 * Records what the parser currently does to every captured feed, into `manifest.json`.
 *
 * Run this when a rule changes, then READ THE DIFF. A generated expectation nobody looked at asserts only that the
 * code does what it currently does, which is not a test - it is a snapshot of a possible bug. The things worth
 * looking at are: any feed that newly throws, any feed whose app count moved a long way, and any warning code that
 * appeared or vanished across the corpus.
 *
 * Usage: node scripts/refresh-corpus-expectations.ts
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FeedError } from '../src/feed-error.ts'
import { sourceKind } from '../src/kinds.ts'
import { parseFeed } from '../src/parse.ts'
import { loadCorpus } from '../src/test-support/corpus.ts'

const FIXTURES = fileURLToPath(new URL('../test/fixtures/feeds/', import.meta.url))
const MANIFEST = join(FIXTURES, 'manifest.json')

interface ManifestShape {
  capturedAt: string
  feeds: Record<string, unknown>[]
}

function main(): void {
  const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8')) as ManifestShape
  const expectations = new Map<string, Record<string, unknown>>()
  const codes = new Map<string, number>()
  let parsed = 0

  for (const entry of loadCorpus()) {
    try {
      const result = parseFeed(entry.body, { url: entry.url })
      parsed += 1
      const warnings = [...new Set(result.warnings.map((warning) => warning.code))].toSorted()
      for (const code of warnings) {
        codes.set(code, (codes.get(code) ?? 0) + 1)
      }
      expectations.set(entry.id, { apps: result.apps.length, kind: sourceKind(result.apps), warnings })
    } catch (error) {
      if (!(error instanceof FeedError)) {
        throw error
      }
      expectations.set(entry.id, { throws: error.reason })
    }
  }

  manifest.feeds = manifest.feeds.map((feed) => ({
    ...feed,
    expected: expectations.get(String(feed['id'])) ?? null
  }))

  writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`)
  // Formatted here for the same reason ui:baseline formats its output: the manifest is committed and read in
  // review, so the formatter and this script must not rewrite each other on every run.
  execFileSync('pnpm', ['exec', 'oxfmt', MANIFEST], { stdio: 'ignore' })

  const thrown = [...expectations.values()].filter((value) => value['throws'] !== undefined)
  const reasons = new Map<string, number>()
  for (const value of thrown) {
    const reason = String(value['throws'])
    reasons.set(reason, (reasons.get(reason) ?? 0) + 1)
  }

  console.log(`parsed ${parsed} of ${expectations.size}`)
  console.log(`threw: ${[...reasons].map(([reason, count]) => `${reason} x${count}`).join(', ') || 'none'}`)
  console.log('warning codes, by how many feeds carry them:')
  for (const [code, count] of [...codes].toSorted((a, b) => b[1] - a[1])) {
    console.log(`  ${String(count).padStart(4)}  ${code}`)
  }
}

main()
