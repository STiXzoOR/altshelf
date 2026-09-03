/** A source's own news items. Keyed by the identifier the feed gives them. */
import { boolean, index, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core'
import { sourcesTable } from './sources.ts'

export const newsTable = pgTable(
  'news',
  {
    sourceId: text('source_id')
      .notNull()
      .references(() => sourcesTable.id, { onDelete: 'cascade' }),
    identifier: text('identifier').notNull(),
    date: timestamp('date', { withTimezone: true }),
    title: text('title'),
    caption: text('caption'),
    tint: text('tint'),
    imageUrl: text('image_url'),
    url: text('url'),
    appBundleId: text('app_bundle_id'),
    notify: boolean('notify').notNull().default(false)
  },
  (table) => [primaryKey({ columns: [table.sourceId, table.identifier] }), index('news_date_idx').on(table.date)]
)

export type NewsRow = typeof newsTable.$inferSelect
export type NewsInsert = typeof newsTable.$inferInsert
