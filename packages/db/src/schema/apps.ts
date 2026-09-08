import { index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { instant, jsonArray, jsonDoc } from './columns.ts'
import { sourcesTable } from './sources.ts'

export const appsTable = sqliteTable(
  'apps',
  {
    sourceId: text('source_id')
      .notNull()
      .references(() => sourcesTable.id, { onDelete: 'cascade' }),
    bundleId: text('bundle_id').notNull(),
    marketplaceId: text('marketplace_id'),
    name: text('name').notNull(),
    subtitle: text('subtitle'),
    developer: text('developer'),
    description: text('description'),
    iconUrl: text('icon_url'),
    tint: text('tint'),
    category: text('category'),
    screenshots: jsonDoc<unknown>('screenshots'),
    permissions: jsonDoc<unknown>('permissions'),
    beta: integer('beta', { mode: 'boolean' }).notNull().default(false),
    patreon: jsonDoc<unknown>('patreon'),
    kinds: jsonArray<string>('kinds')
      .notNull()
      .$defaultFn(() => []),
    latestVersion: text('latest_version'),
    latestDate: instant('latest_date'),
    minOs: text('min_os'),
    size: integer('size'),
    iconBlur: text('icon_blur'),
    localized: jsonDoc<unknown>('localized')
  },
  (table) => [
    primaryKey({ columns: [table.sourceId, table.bundleId] }),
    index('apps_category_idx').on(table.category),
    index('apps_source_idx').on(table.sourceId),
    index('apps_bundle_idx').on(table.bundleId)
  ]
)

export type AppRow = typeof appsTable.$inferSelect
export type AppInsert = typeof appsTable.$inferInsert
