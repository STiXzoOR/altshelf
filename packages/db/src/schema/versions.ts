import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { instant, jsonDoc } from './columns.ts'
import { sourcesTable } from './sources.ts'

export const versionsTable = sqliteTable(
  'versions',
  {
    sourceId: text('source_id')
      .notNull()
      .references(() => sourcesTable.id, { onDelete: 'cascade' }),
    bundleId: text('bundle_id').notNull(),
    version: text('version').notNull(),
    build: text('build').notNull().default(''),
    date: instant('date'),
    notes: text('notes'),
    downloadUrl: text('download_url'),
    assetUrls: jsonDoc<unknown>('asset_urls'),
    size: integer('size'),
    minOs: text('min_os'),
    maxOs: text('max_os'),
    sha256: text('sha256'),
    kind: text('kind'),
    position: integer('position').notNull().default(0)
  },
  (table) => [
    primaryKey({ columns: [table.sourceId, table.bundleId, table.version, table.build] }),
    index('versions_app_idx').on(table.sourceId, table.bundleId, table.position)
  ]
)

export type VersionRow = typeof versionsTable.$inferSelect
export type VersionInsert = typeof versionsTable.$inferInsert
