/**
 * The hub's own view of an app, and the search over it.
 *
 * Search is spec §6's: `websearch_to_tsquery` over the generated `search` column ranked by `ts_rank_cd` with a
 * trust boost, unioned with a trigram similarity match for typos. The union is the part that matters — a visitor
 * who mistypes one letter otherwise gets an empty page, which reads as "this app is not here" rather than "try
 * again", and the catalogue is full of names nobody spells right the first time.
 *
 * `simple` rather than `english`: the catalogue is written in many languages and an English stemmer mangles most
 * of them.
 */
import { and, eq, sql } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { type CatalogRow, catalogTable } from '../schema/catalog.ts'

export interface SearchFilters {
  category?: string
  /** Lower is better; 1 means developer or official only. */
  maxTrustRank?: number
  limit?: number
}

/**
 * Below this a trigram match is noise rather than a near miss. Spec §6 fixes it at 0.3.
 *
 * `word_similarity` rather than `similarity`, which spec §6 names loosely: `similarity` compares the query to the
 * whole name, so `delda` against `Delta Emulator` scores below any useful floor purely because the name is longer.
 * `word_similarity` scores the best-matching run of words, which is what a visitor mistyping one word means.
 */
const SIMILARITY_FLOOR = 0.3

export const catalog = {
  async byBundleId(db: Db, bundleId: string): Promise<CatalogRow | undefined> {
    const rows = await db.select().from(catalogTable).where(eq(catalogTable.bundleId, bundleId)).limit(1)
    return rows[0]
  },

  async search(db: Db, query: string, filters: SearchFilters): Promise<CatalogRow[]> {
    const trimmed = query.trim()
    if (trimmed === '') {
      return []
    }

    const matches = sql`(
      ${catalogTable.search} @@ websearch_to_tsquery('simple', ${trimmed})
      or word_similarity(${trimmed}, ${catalogTable.name}) > ${SIMILARITY_FLOOR}
    )`

    const conditions = [matches]
    if (filters.category !== undefined) {
      conditions.push(eq(catalogTable.category, filters.category))
    }
    if (filters.maxTrustRank !== undefined) {
      conditions.push(sql`${catalogTable.minTrustRank} <= ${filters.maxTrustRank}`)
    }

    return (
      db
        .select()
        .from(catalogTable)
        .where(and(...conditions))
        // Text relevance first, then the trust boost, then how close the name is. A community source's exact match
        // should still beat an official source's near miss, which is why rank leads.
        .orderBy(
          sql`ts_rank_cd(${catalogTable.search}, websearch_to_tsquery('simple', ${trimmed})) desc`,
          sql`${catalogTable.minTrustRank} asc`,
          sql`word_similarity(${trimmed}, ${catalogTable.name}) desc`
        )
        .limit(filters.limit ?? 50)
    )
  }
}
