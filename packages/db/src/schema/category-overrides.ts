import { sqliteTable, text } from 'drizzle-orm/sqlite-core'
import type { Category } from '@altshelf/core/categories'

/** The registry's reviewed categories, as rows a recompute can read (redesign spec §7.8). */
export const categoryOverridesTable = sqliteTable('category_overrides', {
  bundleId: text('bundle_id').primaryKey(),
  category: text('category').$type<Category>().notNull()
})
