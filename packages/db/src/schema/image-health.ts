import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { instant } from './columns.ts'

export const imageHealthTable = sqliteTable('image_health', {
  url: text('url').primaryKey(),
  status: text('status').notNull(),
  checkedAt: instant('checked_at')
    .notNull()
    .$defaultFn(() => new Date()),
  contentType: text('content_type'),
  width: integer('width'),
  height: integer('height')
})

export type ImageHealthRow = typeof imageHealthTable.$inferSelect
export type ImageHealthInsert = typeof imageHealthTable.$inferInsert
