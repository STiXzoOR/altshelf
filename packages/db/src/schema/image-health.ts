/**
 * Whether a remote image is reachable, and how big it is.
 *
 * Keyed by URL rather than by app, because sources copy each other's artwork and the same URL is served by many
 * listings — checking it once per app would multiply the requests for no extra information.
 *
 * Nothing writes here until milestone 7. The table exists now because adding a column to a live database later is
 * more disruptive than one nobody has filled in yet.
 */
import { integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

export const imageHealthTable = pgTable('image_health', {
  url: text('url').primaryKey(),
  status: text('status').notNull(),
  checkedAt: timestamp('checked_at', { withTimezone: true }).notNull().defaultNow(),
  contentType: text('content_type'),
  width: integer('width'),
  height: integer('height')
})

export type ImageHealthRow = typeof imageHealthTable.$inferSelect
export type ImageHealthInsert = typeof imageHealthTable.$inferInsert
