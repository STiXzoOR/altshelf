/**
 * Turns the source-landscape research table into the registry, once.
 *
 * Committed rather than run-and-forgotten, because it is the record of how 287 permanent public URLs were derived,
 * and because `seed.test.ts` re-runs it to prove the derivation is stable. A generator whose output depended on
 * iteration order would quietly renumber slugs on the next run, and a slug is a URL somebody has already shared.
 *
 * Run: `pnpm --filter @altshelf/registry seed`
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { normalizeSourceId } from '@altshelf/core/source-id'
import { type RegistryEntry, registryEntrySchema } from '../src/schema.ts'
import { flagsFor, originsFor, slugFor, trustFor } from '../src/seed-rules.ts'

/** The survey date. Every entry records the state of the world the table describes, not the day it was written out. */
const ADDED = '2026-09-02'

const TABLE = join(import.meta.dirname, '../../../docs/research/2026-09-02-source-landscape/sources-table.md')

export interface SeedResult {
  entries: RegistryEntry[]
  /** URLs dropped because another row already claimed the same normalised identity. */
  collapsed: string[]
  /** URLs dropped because they could never be a registry entry — not HTTPS, or not a URL at all. */
  rejected: string[]
}

/** Reads the pipe table, skipping its header and separator rows. */
function rows(markdown: string): string[][] {
  return markdown
    .split('\n')
    .filter((line) => line.startsWith('|'))
    .slice(2)
    .map((line) =>
      line
        .trim()
        .replaceAll(/^\||\|$/g, '')
        .split('|')
        .map((cell) => cell.trim())
    )
}

export function seedFromTable(markdown: string): SeedResult {
  const entries: RegistryEntry[] = []
  const collapsed: string[] = []
  const rejected: string[] = []
  const taken = new Set<string>()
  const identities = new Set<string>()

  for (const cells of rows(markdown)) {
    const name = cells[1] ?? ''
    const url = (cells[2] ?? '').replaceAll('`', '').trim()

    let identity: string
    try {
      identity = normalizeSourceId(url)
      if (!url.startsWith('https://')) {
        throw new TypeError('not https')
      }
    } catch {
      rejected.push(url)
      continue
    }

    // Spec §5.3: mirrors and shortlinks collapse to one entry. Two rows whose URLs normalise to the same id are one
    // source, and seeding both would put the same feed on the site behind two storefronts.
    if (identities.has(identity)) {
      collapsed.push(url)
      continue
    }
    identities.add(identity)

    const slug = slugFor({ name, url }, taken)
    taken.add(slug)

    entries.push(
      registryEntrySchema.parse({
        $schema: '../../schema/source.schema.json',
        slug,
        url,
        trust: trustFor(name, url),
        flags: flagsFor(cells[6] ?? ''),
        origins: originsFor(cells[3] ?? ''),
        added: ADDED,
        addedBy: 'seed',
        blocked: false
      })
    )
  }

  return { entries, collapsed, rejected }
}

export async function writeSeed(dir: string, entries: readonly RegistryEntry[]): Promise<void> {
  await mkdir(dir, { recursive: true })
  for (const entry of entries) {
    await writeFile(join(dir, `${entry.slug}.json`), `${JSON.stringify(entry, null, 2)}\n`)
  }
}

if (process.argv[1]?.endsWith('seed-from-table.ts')) {
  const result = seedFromTable(await readFile(TABLE, 'utf8'))
  await writeSeed(join(import.meta.dirname, '../registry/sources'), result.entries)
  process.stdout.write(
    `wrote ${result.entries.length} entries; ` +
      `collapsed ${result.collapsed.length} mirrors; rejected ${result.rejected.length}\n`
  )
  for (const url of result.rejected) {
    process.stdout.write(`  rejected: ${url}\n`)
  }
}
