import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { instant } from './columns.ts'
import { sourcesTable } from './sources.ts'

export const newsTable = sqliteTable(
  'news',
  {
    sourceId: text('source_id')
      .notNull()
      .references(() => sourcesTable.id, { onDelete: 'cascade' }),
    identifier: text('identifier').notNull(),
    date: instant('date'),
    title: text('title'),
    caption: text('caption'),
    tint: text('tint'),
    imageUrl: text('image_url'),
    url: text('url'),
    appBundleId: text('app_bundle_id'),
    notify: integer('notify', { mode: 'boolean' }).notNull().default(false)
  },
  (table) => [
    primaryKey({ columns: [table.sourceId, table.identifier] }),
    index('news_date_idx').on(table.date),
    index('news_source_idx').on(table.sourceId)
  ]
)

export type NewsRow = typeof newsTable.$inferSelect
export type NewsInsert = typeof newsTable.$inferInsert
