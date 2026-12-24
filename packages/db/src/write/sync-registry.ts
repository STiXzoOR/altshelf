/**
 * Makes the `sources` table agree with the registry files.
 *
 * Run at the start of every index, so a merged pull request becomes rows on the next tick rather than waiting for a
 * deploy step of its own. It writes only what a reviewer decided — slug, URL, trust, flags, origins, blocked — and
 * never touches what the last fetch found, because those are the indexer's and overwriting them would blank a
 * storefront on every tick.
 *
 * One statement, not one per entry. Upserting 285 rows individually meant 285 round-trips to a database in another
 * region, which took over a minute before a single source had been fetched — the run's own budget spent on
 * bookkeeping.
 *
 * An entry whose address has changed keeps its row. The id comes from the address, so the row moves to the new one with
 * everything the last fetch found: the page stays as it was until the new address has answered.
 *
 * A row whose entry has disappeared is deleted, and before the others are written, because an entry may take over what it
 * leaves. ADR 0001 makes the registry the only gate, so a source nothing
 * authorises must stop being served and stop being fetched; its apps, versions and news go with it through the
 * cascade.
 */
import { eq, notInArray, sql } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { appsTable } from '../schema/apps.ts'
import { fetchLogTable } from '../schema/fetch-log.ts'
import { newsTable } from '../schema/news.ts'
import { sourcesTable } from '../schema/sources.ts'
import { versionsTable } from '../schema/versions.ts'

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

/** The tables whose rows belong to a source. */
const OWNED = [appsTable, versionsTable, newsTable, fetchLogTable]

/** Gives each source whose address changed its new id, and leaves the row under the old one for the caller to delete. */
async function moveSources(db: Db, entries: readonly RegistryFacts[]): Promise<void> {
  const present = await db.select({ id: sourcesTable.id, slug: sourcesTable.slug }).from(sourcesTable)
  const idOf = new Map(present.map((row) => [row.slug, row.id]))
  const known = new Set(present.map((row) => row.id))
  const wanted = new Set(entries.map((entry) => entry.id))

  for (const entry of entries) {
    const old = idOf.get(entry.slug)
    // An old id another entry has taken is that entry's row, and a new id with a row already has what it needs.
    if (old === undefined || known.has(entry.id) || wanted.has(old)) {
      continue
    }
    const rows = await db.select().from(sourcesTable).where(eq(sourcesTable.id, old))
    // The slug is unique and still the old row's, so the id stands in for it until the entry is written. The validators
    // are the old server's.
    const moved = rows.map((row) => ({ ...row, id: entry.id, slug: entry.id, etag: null, lastModified: null }))
    await db.insert(sourcesTable).values(moved)
    for (const table of OWNED) {
      await db.update(table).set({ sourceId: entry.id }).where(eq(table.sourceId, old))
    }
  }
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

  await moveSources(db, entries)
  await db.delete(sourcesTable).where(
    notInArray(
      sourcesTable.id,
      entries.map((entry) => entry.id)
    )
  )

  // A slug is unique at every moment, so one that is about to change makes way before another entry takes it.
  const slugOf = new Map(entries.map((entry) => [entry.id, entry.slug]))
  for (const row of await db.select({ id: sourcesTable.id, slug: sourcesTable.slug }).from(sourcesTable)) {
    if (row.slug !== slugOf.get(row.id)) {
      await db.update(sourcesTable).set({ slug: row.id }).where(eq(sourcesTable.id, row.id))
    }
  }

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

  return entries.length
}
