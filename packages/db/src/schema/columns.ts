/**
 * Column types Drizzle does not ship.
 *
 * `tsvector` matters: a generated column declared `text` but computed with `to_tsvector` asks Postgres for an
 * implicit cast that does not exist, so the migration fails on the way in. Declaring the real type is also what
 * lets the GIN index and `websearch_to_tsquery` work without a cast at query time.
 */
import { customType } from 'drizzle-orm/pg-core'

export const tsvector = customType<{ data: string; driverData: string }>({
  dataType: () => 'tsvector'
})
