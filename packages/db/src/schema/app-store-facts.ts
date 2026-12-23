import { sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { instant } from './columns.ts'

/**
 * What the App Store says about a bundle id, kept between runs (redesign spec §7.8).
 *
 * A row with no genre is an answer too: the App Store was asked and has no such app, so it is not asked again until
 * the row is a week old.
 */
export const appStoreFactsTable = sqliteTable('app_store_facts', {
  bundleId: text('bundle_id').primaryKey(),
  genre: text('genre'),
  artist: text('artist'),
  checkedAt: instant('checked_at').notNull()
})
