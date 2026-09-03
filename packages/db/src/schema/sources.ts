/**
 * One row per registry entry, plus everything the last fetch found and everything the next fetch needs.
 *
 * Registry fields are copied here rather than joined from the files because pages read the database and nothing
 * else; the indexer upserts them at the start of every run, so a merged pull request becomes rows without a deploy
 * step of its own.
 */
import { boolean, index, integer, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core'
import { flagEnum, sourceKindEnum, sourceStatusEnum, trustEnum } from './enums.ts'

export const sourcesTable = pgTable(
  'sources',
  {
    /** The normalised source id (spec §2), which is the identity everything else joins on. */
    id: text('id').primaryKey(),

    // From the registry.
    slug: text('slug').notNull().unique(),
    url: text('url').notNull(),
    trust: trustEnum('trust').notNull(),
    flags: flagEnum('flags').array().notNull().default([]),
    origins: text('origins').array().notNull().default([]),
    blocked: boolean('blocked').notNull().default(false),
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
    featuredApps: text('featured_apps').array().notNull().default([]),
    kind: sourceKindEnum('kind').notNull().default('unknown'),
    appCount: integer('app_count').notNull().default(0),
    localized: jsonb('localized'),

    // Health, and what the next fetch needs.
    status: sourceStatusEnum('status').notNull().default('never'),
    error: text('error'),
    consecutiveFailures: integer('consecutive_failures').notNull().default(0),
    nextFetchAt: timestamp('next_fetch_at', { withTimezone: true }),
    lastFetchedAt: timestamp('last_fetched_at', { withTimezone: true }),
    lastChangedAt: timestamp('last_changed_at', { withTimezone: true }),
    etag: text('etag'),
    lastModified: text('last_modified'),
    contentHash: text('content_hash'),
    bytes: integer('bytes'),
    durationMs: integer('duration_ms')
  },
  (table) => [
    // The run selects the most overdue sources on every tick, so this is the index the cron depends on.
    index('sources_next_fetch_at_idx').on(table.nextFetchAt),
    index('sources_blocked_idx').on(table.blocked)
  ]
)

export type SourceRow = typeof sourcesTable.$inferSelect
export type SourceInsert = typeof sourcesTable.$inferInsert
