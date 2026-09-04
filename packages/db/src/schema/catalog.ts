/**
 * One row per bundle id across every source: the hub's own view of an app.
 *
 * `apps` answers "what does this source say about this app"; this answers "what is this app, and who carries it".
 * Search and browse read here, so one app is one result no matter how many sources list it, and the canonical
 * listing (spec §6) decides whose text and artwork are shown.
 */
import { sql } from 'drizzle-orm'
import { index, integer, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import { tsvector } from './columns.ts'
import { flagEnum } from './enums.ts'

export const catalogTable = pgTable(
  'catalog',
  {
    bundleId: text('bundle_id').primaryKey(),
    /** The source whose listing is shown, by the trust-then-recency-then-size rule of spec §6. */
    canonicalSourceId: text('canonical_source_id').notNull(),
    sourceIds: text('source_ids').array().notNull().default([]),
    sourceCount: integer('source_count').notNull().default(0),
    name: text('name').notNull(),
    // The canonical listing's line under the name, who made it, and its artwork: a lockup is a name and a line
    // (§19.6) and a Today card is a screenshot, and the hub reads them without a join.
    subtitle: text('subtitle'),
    developer: text('developer'),
    screenshots: jsonb('screenshots'),
    iconUrl: text('icon_url'),
    tint: text('tint'),
    category: text('category'),
    kinds: text('kinds').array().notNull().default([]),
    latestDate: timestamp('latest_date', { withTimezone: true }),
    /** The union of the carrying sources' flags: an app is as flagged as the most flagged source offering it. */
    flags: flagEnum('flags').array().notNull().default([]),
    /** Lowest is best. Ordering by trust needs a number, and `official` sorting after `community` alphabetically. */
    minTrustRank: integer('min_trust_rank').notNull().default(3),

    search: tsvector('search')
      .generatedAlwaysAs(
        (): ReturnType<typeof sql> =>
          sql`to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(subtitle, '') || ' ' || coalesce(developer, '') || ' ' || bundle_id)`
      )
      .notNull()
  },
  (table) => [
    index('catalog_search_idx').using('gin', table.search),
    index('catalog_name_trgm_idx').using('gin', sql`${table.name} gin_trgm_ops`),
    index('catalog_latest_date_idx').on(table.latestDate),
    index('catalog_category_idx').on(table.category)
  ]
)

export type CatalogRow = typeof catalogTable.$inferSelect
export type CatalogInsert = typeof catalogTable.$inferInsert
