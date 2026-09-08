import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'
import { instant, jsonDoc } from './columns.ts'
import { sourcesTable } from './sources.ts'

export const fetchLogTable = sqliteTable(
  'fetch_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    sourceId: text('source_id')
      .notNull()
      .references(() => sourcesTable.id, { onDelete: 'cascade' }),
    at: instant('at')
      .notNull()
      .$defaultFn(() => new Date()),
    status: text('status').notNull(),
    httpStatus: integer('http_status'),
    bytes: integer('bytes'),
    durationMs: integer('duration_ms'),
    warnings: jsonDoc<unknown>('warnings'),
    changed: integer('changed', { mode: 'boolean' }).notNull().default(false)
  },
  (table) => [index('fetch_log_source_at_idx').on(table.sourceId, table.at)]
)

export type FetchLogRow = typeof fetchLogTable.$inferSelect
export type FetchLogInsert = typeof fetchLogTable.$inferInsert
