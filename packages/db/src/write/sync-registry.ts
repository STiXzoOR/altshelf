/**
 * Makes the `sources` table agree with the registry files.
 *
 * Run at the start of every index, so a merged pull request becomes rows on the next tick rather than waiting for a
 * deploy step of its own. It writes only what a reviewer decided — slug, URL, trust, flags, origins, blocked — and
 * never touches what the last fetch found, because those are the indexer's and overwriting them would blank a
 * storefront every six hours.
 *
 * One statement, not one per entry. Upserting 285 rows individually meant 285 round-trips to a database in another
 * region, which took over a minute before a single source had been fetched — the run's own budget spent on
 * bookkeeping.
 *
 * A row whose entry has disappeared is deleted. ADR 0001 makes the registry the only gate, so a source nothing
 * authorises must stop being served and stop being fetched; its apps, versions and news go with it through the
 * cascade.
 */
import { notInArray, sql } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { sourcesTable } from '../schema/sources.ts'

export interface RegistryFacts {
  id: string
  slug: string
  url: string
  trust: 'official' | 'developer' | 'community' | 'unverified'
  flags: ('nsfw' | 'tweaked' | 'jailbreak')[]
  origins: string[]
  blocked: boolean
  group?: string
}

export async function syncRegistry(db: Db, entries: readonly RegistryFacts[]): Promise<number> {
  // An empty registry is a loader that failed or a path that moved, not an instruction to empty the site.
  if (entries.length === 0) {
    return 0
  }

  const rows = entries.map((entry) => ({
    id: entry.id,
    slug: entry.slug,
    url: entry.url,
    trust: entry.trust,
    flags: entry.flags,
    origins: entry.origins,
    blocked: entry.blocked,
    groupName: entry.group ?? null
  }))

  // `excluded` is the row the insert would have written, so every conflicting row takes the registry's value
  // without naming it twice. Chunked because one statement carries a bounded number of parameters.
  const CHUNK = 250
  for (let start = 0; start < rows.length; start += CHUNK) {
    await db
      .insert(sourcesTable)
      .values(rows.slice(start, start + CHUNK))
      .onConflictDoUpdate({
        target: sourcesTable.id,
        set: {
          slug: sql`excluded.slug`,
          url: sql`excluded.url`,
          trust: sql`excluded.trust`,
          flags: sql`excluded.flags`,
          origins: sql`excluded.origins`,
          blocked: sql`excluded.blocked`,
          groupName: sql`excluded.group_name`
        }
      })
  }

  await db.delete(sourcesTable).where(
    notInArray(
      sourcesTable.id,
      entries.map((entry) => entry.id)
    )
  )

  return entries.length
}
