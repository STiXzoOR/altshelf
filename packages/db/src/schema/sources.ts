import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { instant, jsonArray, jsonDoc } from './columns.ts'
import type { Flag, SourceKind, SourceStatus, Trust } from './enums.ts'

export const sourcesTable = sqliteTable(
  'sources',
  {
    id: text('id').primaryKey(),
    // From the registry.
    slug: text('slug').notNull().unique(),
    url: text('url').notNull(),
    trust: text('trust').$type<Trust>().notNull(),
    flags: jsonArray<Flag>('flags')
      .notNull()
      .$defaultFn(() => []),
    origins: jsonArray<string>('origins')
      .notNull()
      .$defaultFn(() => []),
    blocked: integer('blocked', { mode: 'boolean' }).notNull().default(false),
    groupName: text('group_name'),
    // From the feed, as of the last successful fetch.
    name: text('name'),
    subtitle: text('subtitle'),
    description: text('description'),
    iconUrl: text('icon_url'),
    headerUrl: text('header_url'),
    tint: text('tint'),
    website: text('website'),
    patreonUrl: text('patreon_url'),
    featuredApps: jsonArray<string>('featured_apps')
      .notNull()
      .$defaultFn(() => []),
    /** The feed's own `nsfw`, which is a claim. `flags` holds what a reviewer decided. */
    feedNsfw: integer('feed_nsfw', { mode: 'boolean' }).notNull().default(false),
    kind: text('kind').$type<SourceKind>().notNull().default('unknown'),
    appCount: integer('app_count').notNull().default(0),
    localized: jsonDoc<unknown>('localized'),
    // Health, and what the next fetch needs. The snapshot is the indexer's memory as well as the site's catalogue
    // (ADR 0044), so the etag and the failure count live here between runs.
    status: text('status').$type<SourceStatus>().notNull().default('never'),
    error: text('error'),
    consecutiveFailures: integer('consecutive_failures').notNull().default(0),
    nextFetchAt: instant('next_fetch_at'),
    lastFetchedAt: instant('last_fetched_at'),
    lastChangedAt: instant('last_changed_at'),
    etag: text('etag'),
    lastModified: text('last_modified'),
    contentHash: text('content_hash'),
    bytes: integer('bytes'),
    durationMs: integer('duration_ms')
  },
  (table) => [
    // The run selects the most overdue sources on every tick, so this is the index the schedule depends on.
    index('sources_next_fetch_at_idx').on(table.nextFetchAt),
    index('sources_blocked_idx').on(table.blocked)
  ]
)

export type SourceRow = typeof sourcesTable.$inferSelect
export type SourceInsert = typeof sourcesTable.$inferInsert
