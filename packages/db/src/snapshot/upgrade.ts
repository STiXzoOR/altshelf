import { DatabaseSync } from 'node:sqlite'
import { SCHEMA_SQL } from './create.ts'

interface ColumnInfo {
  name: string
  type: string
  notnull: number
  dflt_value: string | null
}

const tablesOf = (file: DatabaseSync): Map<string, string> => {
  const rows = file.prepare("select name, sql from sqlite_master where type = 'table'").all()
  return new Map(rows.map((row) => [String(row['name']), String(row['sql'])]))
}

const columnsOf = (file: DatabaseSync, table: string): ColumnInfo[] =>
  file
    .prepare('select name, type, "notnull", dflt_value from pragma_table_info(?)')
    .all(table) as unknown as ColumnInfo[]

/** The column as `alter table … add column` takes it. SQLite requires a default on one that is not null. */
const definitionOf = (column: ColumnInfo): string =>
  [
    `"${column.name}"`,
    column.type,
    ...(column.notnull === 1 ? ['not null'] : []),
    ...(column.dflt_value === null ? [] : [`default ${column.dflt_value}`])
  ].join(' ')

/** The tables a feed is written into. A column one of them gains is empty until the feed is read again. */
const FEED_TABLES = new Set(['sources', 'apps', 'versions', 'news'])

/** Adds each table and column `current` has and `file` lacks, and has every feed read again if one of its own is new. */
function addMissing(file: DatabaseSync, current: DatabaseSync): void {
  const existing = tablesOf(file)
  let hasNewFeedColumn = false
  for (const [table, sql] of tablesOf(current)) {
    if (!existing.has(table)) {
      file.exec(sql)
      continue
    }

    const present = new Set(columnsOf(file, table).map((column) => column.name))
    for (const column of columnsOf(current, table)) {
      if (!present.has(column.name)) {
        file.exec(`alter table "${table}" add column ${definitionOf(column)}`)
        hasNewFeedColumn ||= FEED_TABLES.has(table)
      }
    }
  }

  if (hasNewFeedColumn) {
    file.exec('update sources set etag = null, last_modified = null, content_hash = null')
  }
}

/**
 * Gives a snapshot an earlier release wrote the tables and columns it has gained since.
 *
 * The published file outlives the code that wrote it (ADR 0044): the next run opens it because it is the indexer's
 * memory, and the next build renders from it before any run has written a newer one. Without this, a release that
 * adds a column fails both. Only additions are made, each with its default, and the next run fills them in. A feed
 * that has not changed would answer that run "not modified" and leave a new column empty, so an upgrade that adds one
 * also forgets every feed's validators and hash.
 *
 * It is one transaction. Stopped halfway, a file would have the new column and still its validators, and the next
 * upgrade would see nothing left to do.
 *
 * A 0-byte file is refused and left alone. SQLite would open it as an empty database, but it is what a failed download
 * leaves, and starting from nothing would drop every source that is offline today. Delete the file to start afresh.
 *
 * What is missing is read off a fresh database built from the same SQL, so there is no list of changes to keep.
 */
export function upgradeSnapshot(path: string): void {
  const current = new DatabaseSync(':memory:')
  const file = new DatabaseSync(path)
  try {
    for (const statement of SCHEMA_SQL) {
      current.exec(statement)
    }
    if (tablesOf(file).size === 0) {
      throw new Error(`${path} is empty, not a snapshot`)
    }

    file.exec('begin immediate')
    addMissing(file, current)
    file.exec('commit')
  } catch (error) {
    if (file.isTransaction) {
      file.exec('rollback')
    }
    throw error
  } finally {
    file.close()
    current.close()
  }
}
