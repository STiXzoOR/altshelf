/**
 * Imports a capture directory into `test/fixtures/feeds/`, once per capture.
 *
 * The capture is a flat directory of `<hash>.body`, `<hash>.hdr` and `<hash>.meta` triples produced by the
 * source-landscape survey. The `.meta` line is tab-separated: status, url, content type, bytes, redirects, seconds.
 *
 * Bodies are stored gzipped. Raw they are 37 MB; gzipped they are around 5 MB, because they are JSON. A repository
 * everyone clones should not carry 37 MB of JSON to save a `gunzipSync` call in the test loader. The `.hdr` files
 * are dropped: every value a test needs is in the manifest.
 *
 * Usage: node scripts/import-corpus.ts <capture directory>
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { normalizeSourceId } from '../src/source-id.ts'

interface Meta {
  status: number
  url: string
  contentType: string
  bytes: number
}

const FIXTURES = new URL('../test/fixtures/feeds/', import.meta.url).pathname

function readMeta(path: string): Meta | null {
  const [status, url, contentType, bytes] = readFileSync(path, 'utf8').trim().split('\t')
  if (status === undefined || url === undefined) {
    return null
  }
  return { status: Number(status), url, contentType: contentType ?? '', bytes: Number(bytes ?? 0) }
}

/** A source id contains slashes and cannot be a filename; percent-encoding is reversible and stays readable. */
export const fixtureFilename = (id: string): string => `${encodeURIComponent(id)}.json.gz`

function main(): void {
  const capture = process.argv[2]
  if (capture === undefined) {
    console.error('usage: node scripts/import-corpus.ts <capture directory>')
    process.exit(2)
  }

  mkdirSync(FIXTURES, { recursive: true })

  const feeds: { id: string; url: string; status: number; contentType: string; bytes: number; file: string }[] = []
  const skipped: string[] = []
  const seen = new Set<string>()

  for (const name of readdirSync(capture)
    .filter((f) => f.endsWith('.body'))
    .toSorted()) {
    const hash = name.replace(/\.body$/, '')
    const meta = readMeta(join(capture, `${hash}.meta`))
    const body = readFileSync(join(capture, name))

    if (meta === null || meta.status !== 200 || body.byteLength === 0) {
      skipped.push(`${hash}: ${meta === null ? 'no meta' : meta.status !== 200 ? `status ${meta.status}` : 'empty'}`)
      continue
    }

    let id: string
    try {
      id = normalizeSourceId(meta.url)
    } catch {
      skipped.push(`${hash}: unparseable url ${meta.url}`)
      continue
    }

    // Two captures of one address are one source; keep the first and record nothing twice.
    if (seen.has(id)) {
      skipped.push(`${hash}: duplicate of ${id}`)
      continue
    }
    seen.add(id)

    const file = fixtureFilename(id)
    writeFileSync(join(FIXTURES, file), gzipSync(body, { level: 9 }))
    feeds.push({ id, url: meta.url, status: meta.status, contentType: meta.contentType, bytes: body.byteLength, file })
  }

  const ordered = feeds.toSorted((a, b) => a.id.localeCompare(b.id))
  writeFileSync(
    join(FIXTURES, 'manifest.json'),
    `${JSON.stringify({ capturedAt: '2026-09-02', feeds: ordered }, null, 2)}\n`
  )
  // Formatted here for the same reason ui:baseline formats its output: the manifest is committed and read in
  // review, so the formatter and this script must not rewrite each other on every run.
  execFileSync('pnpm', ['exec', 'oxfmt', join(FIXTURES, 'manifest.json')], { stdio: 'ignore' })

  console.log(`imported ${ordered.length} feeds, skipped ${skipped.length}`)
  for (const line of skipped) {
    console.log(`  skipped ${line}`)
  }
}

main()
