import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { instant, jsonArray, jsonDoc } from './columns.ts'
import type { Flag } from './enums.ts'

export const catalogTable = sqliteTable(
  'catalog',
  {
    bundleId: text('bundle_id').primaryKey(),
    canonicalSourceId: text('canonical_source_id').notNull(),
    sourceIds: jsonArray<string>('source_ids')
      .notNull()
      .$defaultFn(() => []),
    sourceCount: integer('source_count').notNull().default(0),
    name: text('name').notNull(),
    // The canonical listing's line under the name, who made it, and its artwork: a lockup is a name and a line
    // (§19.6) and a Today card is a screenshot, and the hub reads them without a join.
    subtitle: text('subtitle'),
    developer: text('developer'),
    screenshots: jsonDoc<unknown>('screenshots'),
    iconUrl: text('icon_url'),
    tint: text('tint'),
    category: text('category'),
    kinds: jsonArray<string>('kinds')
      .notNull()
      .$defaultFn(() => []),
    latestDate: instant('latest_date'),
    flags: jsonArray<Flag>('flags')
      .notNull()
      .$defaultFn(() => []),
    minTrustRank: integer('min_trust_rank').notNull().default(3)
  },
  // Search is the `catalog_fts` FTS5 table beside this one, rebuilt at the end of a run (ADR 0044); the generated
  // `tsvector` and its GIN index went with Postgres.
  (table) => [index('catalog_latest_date_idx').on(table.latestDate), index('catalog_category_idx').on(table.category)]
)

export type CatalogRow = typeof catalogTable.$inferSelect
export type CatalogInsert = typeof catalogTable.$inferInsert
