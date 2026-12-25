import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import type { Label } from '@altshelf/constants/labels'
import { instant, jsonArray, jsonDoc } from './columns.ts'
import type { CategorySource, Flag } from './enums.ts'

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
    // Decided by the index run for every app, unlike `apps.category`, which stays what each feed declared. Where the
    // decision came from is for whoever debugs it and never shown (redesign spec §7.8).
    category: text('category'),
    categoryFrom: text('category_from').$type<CategorySource>().notNull().default('none'),
    emulator: integer('emulator', { mode: 'boolean' }).notNull().default(false),
    kinds: jsonArray<string>('kinds')
      .notNull()
      .$defaultFn(() => []),
    latestDate: instant('latest_date'),
    flags: jsonArray<Flag>('flags')
      .notNull()
      .$defaultFn(() => []),
    // The recommended copy's own, unlike `flags`, which joins every carrier's. Null until a run has decided them,
    // which is not the same as an app with none (`snapshot/upgrade.ts` adds the column to rows without an answer).
    labels: jsonArray<Label>('labels'),
    minTrustRank: integer('min_trust_rank').notNull().default(3)
  },
  // Search is the `catalog_fts` FTS5 table beside this one, rebuilt at the end of a run (ADR 0044); the generated
  // `tsvector` and its GIN index went with Postgres.
  (table) => [index('catalog_latest_date_idx').on(table.latestDate), index('catalog_category_idx').on(table.category)]
)

export type CatalogRow = typeof catalogTable.$inferSelect
export type CatalogInsert = typeof catalogTable.$inferInsert
