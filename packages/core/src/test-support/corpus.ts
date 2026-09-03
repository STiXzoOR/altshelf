/**
 * Reads the captured feed corpus.
 *
 * This is the one module in `@altshelf/core` that touches the filesystem, and it is test support: nothing in the
 * parser, the schemas or the validator imports it, and it exists so that suites in this package and in the indexer
 * can exercise the real data path against real bodies. Keeping it here rather than in `__tests__` is what lets the
 * indexer's MSW handlers serve the same corpus by URL (spec §3.3).
 *
 * Bodies are stored gzipped; `readFixture` decompresses, so no caller knows the difference.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync } from 'node:zlib'

export interface CorpusEntry {
  /** The normalised source id, which is also the manifest key. */
  id: string
  /** The URL the body was fetched from, which is what `parseFeed` must be given. */
  url: string
  status: number
  contentType: string
  bytes: number
  body: Uint8Array
}

/** What the parser is expected to do with a fixture. Written by scripts/refresh-corpus-expectations.ts. */
export interface Expectation {
  /** Set when the body is not a feed; the FeedError reason it must throw. */
  throws?: string
  apps?: number
  kind?: 'pal' | 'classic' | 'mixed'
  /** Distinct warning codes, sorted. */
  warnings?: string[]
}

interface ManifestEntry {
  id: string
  url: string
  status: number
  contentType: string
  bytes: number
  file: string
  expected?: Expectation
}

interface Manifest {
  capturedAt: string
  feeds: ManifestEntry[]
}

// A plain path, not a URL: fixture filenames are percent-encoded source ids, and `new URL` would decode the %2F
// back into a path separator and look in the wrong place.
const FIXTURES = fileURLToPath(new URL('../../test/fixtures/feeds/', import.meta.url))

let cached: Manifest | undefined

export function manifest(): Manifest {
  cached ??= JSON.parse(readFileSync(join(FIXTURES, 'manifest.json'), 'utf8')) as Manifest
  return cached
}

function entryFor(id: string): ManifestEntry {
  const found = manifest().feeds.find((feed) => feed.id === id)
  if (found === undefined) {
    throw new Error(`no fixture for ${id}`)
  }
  return found
}

/** The decompressed body of one fixture. */
export function readFixture(id: string): Uint8Array {
  return new Uint8Array(gunzipSync(readFileSync(join(FIXTURES, entryFor(id).file))))
}

/** Every captured feed, decompressed. Around 25 MB in memory — load it once per suite, not once per case. */
export function loadCorpus(): CorpusEntry[] {
  return manifest().feeds.map((feed) => ({
    id: feed.id,
    url: feed.url,
    status: feed.status,
    contentType: feed.contentType,
    bytes: feed.bytes,
    body: new Uint8Array(gunzipSync(readFileSync(join(FIXTURES, feed.file))))
  }))
}

/** The expected parse result for every fixture, keyed by id. */
export function expectations(): Record<string, Expectation> {
  return Object.fromEntries(manifest().feeds.map((feed) => [feed.id, feed.expected ?? {}]))
}
