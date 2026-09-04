/**
 * The registry as the database holds it, for the one caller that needs to see blocked sources too.
 *
 * `pnpm registry:sync` is the deploy step that turns the folder into rows (spec §5.4), so the table is the registry
 * as far as a serverless function can know. The submit action reads it to refuse a URL already carried, and a
 * blocked source is still carried — blocking is how a source is removed while the record stays — so the query is
 * the indexer's all-rows read rather than a page's visible-only one.
 *
 * Uncached on purpose. A submission is rare and a stale answer here is a duplicate pull request, which costs a
 * reviewer more than the query costs the function.
 */
import { forIndexing } from '@altshelf/db/repository/sources'
import { handle } from '../database.ts'

export interface RegistryIndexEntry {
  slug: string
  /** The normalised source id the registry and the feed's own identity share. */
  id: string
  blocked: boolean
}

export async function registryIndexOf(): Promise<readonly RegistryIndexEntry[]> {
  const rows = await forIndexing(handle())
  return rows.map((row) => ({ slug: row.slug, id: row.id, blocked: row.blocked }))
}
