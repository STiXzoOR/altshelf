/**
 * The App Store's answers, remembered in the snapshot so a run asks about each app once a week.
 *
 * Reading the App Store is the indexer's business. This decides only whom to ask about, and which answers are news.
 */
import { gte, inArray, sql } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { appStoreFactsTable } from '../schema/app-store-facts.ts'

export interface AppStoreFacts {
  /** The App Store's own name for the genre, "Photo & Video". */
  genre: string
  artist: string
}

const FRESH_FOR_MS = 7 * 24 * 60 * 60 * 1000

/** How many rows one upsert carries. */
const BATCH = 500

/** The ids never checked, or checked more than seven days ago, in the order they were given. */
export async function staleAppStoreFacts(db: Db, bundleIds: readonly string[], now: Date): Promise<string[]> {
  const rows = await db
    .select({ bundleId: appStoreFactsTable.bundleId })
    .from(appStoreFactsTable)
    .where(gte(appStoreFactsTable.checkedAt, new Date(now.getTime() - FRESH_FOR_MS)))
  const fresh = new Set(rows.map((row) => row.bundleId))

  return bundleIds.filter((bundleId) => !fresh.has(bundleId))
}

/** Every app the App Store has said it has, by bundle id. */
export async function knownAppStoreFacts(db: Db): Promise<Map<string, AppStoreFacts>> {
  const rows = await db.select().from(appStoreFactsTable)
  const facts = new Map<string, AppStoreFacts>()
  for (const row of rows) {
    if (row.genre !== null && row.artist !== null) {
      facts.set(row.bundleId, { genre: row.genre, artist: row.artist })
    }
  }
  return facts
}

/**
 * Records one answer for every id in `asked`, and returns the ids whose genre is not what it was.
 *
 * `asked` is what the App Store answered about. An id whose request failed does not belong in it: writing "not
 * found" for that one would lose the last good answer and keep the wrong one for a week.
 */
export async function saveAppStoreFacts(
  db: Db,
  asked: readonly string[],
  found: ReadonlyMap<string, AppStoreFacts | null>,
  checkedAt: Date
): Promise<string[]> {
  const before = await db
    .select({ bundleId: appStoreFactsTable.bundleId, genre: appStoreFactsTable.genre })
    .from(appStoreFactsTable)
    .where(inArray(appStoreFactsTable.bundleId, [...asked]))
  const genreBefore = new Map(before.map((row) => [row.bundleId, row.genre]))

  const rows = asked.map((bundleId) => ({
    bundleId,
    genre: found.get(bundleId)?.genre ?? null,
    artist: found.get(bundleId)?.artist ?? null,
    checkedAt
  }))
  for (let start = 0; start < rows.length; start += BATCH) {
    await db
      .insert(appStoreFactsTable)
      .values(rows.slice(start, start + BATCH))
      .onConflictDoUpdate({
        target: appStoreFactsTable.bundleId,
        set: { genre: sql`excluded.genre`, artist: sql`excluded.artist`, checkedAt: sql`excluded.checked_at` }
      })
  }

  return rows.filter((row) => row.genre !== (genreBefore.get(row.bundleId) ?? null)).map((row) => row.bundleId)
}
