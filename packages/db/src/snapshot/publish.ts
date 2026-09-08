import { sql } from 'drizzle-orm'
import type { Snapshot } from './open.ts'

/**
 * Rebuilding search, and writing the file the deployment carries (ADR 0044).
 *
 * The FTS5 index has no copy of the catalogue's text — it reads the columns back from the table — so a rebuild is
 * the whole of keeping it true after a run has rewritten rows. It costs about fifty milliseconds on the production
 * catalogue's three thousand rows, which is less than maintaining it row by row would.
 */
export async function rebuildSearchIndex(db: Snapshot): Promise<void> {
  await db.run(sql`insert into catalog_fts(catalog_fts) values('rebuild')`)
}

/**
 * `vacuum into` writes a clean copy: no free pages, no journal, every index packed. It is what makes a 13 MB file
 * out of the one the indexer has been writing to, and it can be taken while that one is open.
 */
export async function vacuumInto(db: Snapshot, path: string): Promise<void> {
  await db.run(sql`vacuum into ${path}`)
}
