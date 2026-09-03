/**
 * Every version a source lists for an app, newest first by `position`.
 *
 * Keyed with `build` as well as `version` because feeds reuse a version string across builds — the corpus has
 * several — and a key without it silently drops rows on upsert.
 */
import { index, integer, jsonb, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core'
import { sourcesTable } from './sources.ts'

export const versionsTable = pgTable(
  'versions',
  {
    sourceId: text('source_id')
      .notNull()
      .references(() => sourcesTable.id, { onDelete: 'cascade' }),
    bundleId: text('bundle_id').notNull(),
    version: text('version').notNull(),
    /** Empty string when the feed gives no build, because a null cannot be part of a primary key. */
    build: text('build').notNull().default(''),
    date: timestamp('date', { withTimezone: true }),
    notes: text('notes'),
    downloadUrl: text('download_url'),
    assetUrls: jsonb('asset_urls'),
    size: integer('size'),
    minOs: text('min_os'),
    maxOs: text('max_os'),
    sha256: text('sha256'),
    kind: text('kind'),
    /** Index in the feed. 0 is the latest, which is what the storefront shows. */
    position: integer('position').notNull().default(0)
  },
  (table) => [
    primaryKey({ columns: [table.sourceId, table.bundleId, table.version, table.build] }),
    index('versions_app_idx').on(table.sourceId, table.bundleId, table.position)
  ]
)

export type VersionRow = typeof versionsTable.$inferSelect
export type VersionInsert = typeof versionsTable.$inferInsert
