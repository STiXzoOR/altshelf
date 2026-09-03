/**
 * One row per fetch attempt, successful or not.
 *
 * Kept separate from `sources` because `sources` holds the current state and this holds the history: a source that
 * fails intermittently looks healthy in one and obviously broken in the other, and the health issue of spec §11.3
 * needs the second view.
 */
import { boolean, index, integer, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core'
import { sourcesTable } from './sources.ts'

export const fetchLogTable = pgTable(
  'fetch_log',
  {
    id: serial('id').primaryKey(),
    sourceId: text('source_id')
      .notNull()
      .references(() => sourcesTable.id, { onDelete: 'cascade' }),
    at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
    status: text('status').notNull(),
    httpStatus: integer('http_status'),
    bytes: integer('bytes'),
    durationMs: integer('duration_ms'),
    warnings: jsonb('warnings'),
    /** Whether the body differed from the last one. A run is mostly unchanged, and that is the useful signal. */
    changed: boolean('changed').notNull().default(false)
  },
  (table) => [index('fetch_log_source_at_idx').on(table.sourceId, table.at)]
)

export type FetchLogRow = typeof fetchLogTable.$inferSelect
export type FetchLogInsert = typeof fetchLogTable.$inferInsert
