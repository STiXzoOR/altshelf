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
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import type { Db } from '../database.ts'
import { appsTable } from '../schema/apps.ts'
import { type CatalogRow, catalogTable } from '../schema/catalog.ts'
import { type SourceRow, sourcesTable } from '../schema/sources.ts'

/** Which shelf the home page is asking for. §7.1 names two. */
export type ShelfKind = 'recent' | 'popular'

/** One category and how many apps are in it, for the chips the home page offers. */
export interface CategoryCount {
  category: string
  count: number
}

/** A source that carries an app, and what it offers of it. */
export interface Carrier {
  source: SourceRow
  version: string | null
  /** Whether this is the listing whose words and artwork the canonical page shows (spec §6). */
  canonical: boolean
}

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

  /**
   * A home shelf.
   *
   * `recent` is what has been released, so an app the feed never dated sorts last rather than first — Postgres
   * puts nulls first in a descending order, which would fill the shelf with apps nobody has dated. `popular` has
   * no download figures to read, because no feed publishes any: how many sources carry an app is the only signal
   * the catalogue actually holds, and trust breaks the tie.
   */
  async shelf(db: Db, kind: ShelfKind, limit: number): Promise<CatalogRow[]> {
    const order =
      kind === 'recent'
        ? [sql`${catalogTable.latestDate} desc nulls last`]
        : [
            desc(catalogTable.sourceCount),
            sql`${catalogTable.minTrustRank} asc`,
            sql`${catalogTable.latestDate} desc nulls last`
          ]

    return db
      .select()
      .from(catalogTable)
      .orderBy(...order)
      .limit(limit)
  },

  /** Every category with something in it, largest first. A category with no apps is not a chip worth offering. */
  async categories(db: Db): Promise<CategoryCount[]> {
    const rows = await db
      .select({ category: catalogTable.category, count: sql<number>`count(*)::int` })
      .from(catalogTable)
      .where(sql`${catalogTable.category} is not null`)
      .groupBy(catalogTable.category)
      .orderBy(sql`count(*) desc`, catalogTable.category)

    return rows.map((row) => ({ category: row.category ?? '', count: row.count }))
  },

  /**
   * Every source carrying a bundle id, the canonical one first.
   *
   * The join to `sources` filters `blocked`, which is why this is a repository function rather than a page query:
   * a caller reading `catalog.sourceIds` directly would list a source that asked to be removed.
   */
  async carriers(db: Db, bundleId: string): Promise<Carrier[]> {
    const entry = await this.byBundleId(db, bundleId)
    if (entry === undefined) {
      return []
    }

    const rows = await db
      .select({ source: sourcesTable, version: appsTable.latestVersion })
      .from(sourcesTable)
      .innerJoin(appsTable, and(eq(appsTable.sourceId, sourcesTable.id), eq(appsTable.bundleId, bundleId)))
      .where(and(inArray(sourcesTable.id, entry.sourceIds), eq(sourcesTable.blocked, false)))

    return rows
      .map((row) => ({
        source: row.source,
        version: row.version,
        canonical: row.source.id === entry.canonicalSourceId
      }))
      .sort((left, right) => Number(right.canonical) - Number(left.canonical))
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
