/**
 * One row per app per source.
 *
 * Keyed by `(source_id, bundle_id)` because a bundle id is only unique inside one feed: milestone 2's corpus found
 * 545 duplicate bundle ids within a single source, and the whole point of the hub is that several sources carry the
 * same app. `catalog` is what collapses them into one listing.
 */
import { sql } from 'drizzle-orm'
import { boolean, index, integer, jsonb, pgTable, primaryKey, text, timestamp } from 'drizzle-orm/pg-core'
import { tsvector } from './columns.ts'
import { sourcesTable } from './sources.ts'

export const appsTable = pgTable(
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
    screenshots: jsonb('screenshots'),
    permissions: jsonb('permissions'),
    beta: boolean('beta').notNull().default(false),
    patreon: jsonb('patreon'),
    kinds: text('kinds').array().notNull().default([]),
    latestVersion: text('latest_version'),
    latestDate: timestamp('latest_date', { withTimezone: true }),
    minOs: text('min_os'),
    size: integer('size'),
    iconBlur: text('icon_blur'),
    localized: jsonb('localized'),

    // Generated rather than maintained by a trigger: a trigger is a second place the rule lives, and a stale one is
    // invisible until a search misses. `simple` because the catalogue is written in many languages and an English
    // stemmer would mangle most of them.
    search: tsvector('search')
      .generatedAlwaysAs(
        (): ReturnType<typeof sql> =>
          sql`to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(subtitle, '') || ' ' || coalesce(developer, '') || ' ' || bundle_id)`
      )
      .notNull()
  },
  (table) => [
    primaryKey({ columns: [table.sourceId, table.bundleId] }),
    index('apps_search_idx').using('gin', table.search),
    index('apps_name_trgm_idx').using('gin', sql`${table.name} gin_trgm_ops`),
    index('apps_category_idx').on(table.category),
    index('apps_source_idx').on(table.sourceId)
  ]
)

export type AppRow = typeof appsTable.$inferSelect
export type AppInsert = typeof appsTable.$inferInsert
