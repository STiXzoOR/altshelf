import { openSnapshot, type Snapshot } from './snapshot/open.ts'

/**
 * Opening the catalogue (ADR 0044).
 *
 * There is no connection string and no pool any more: the catalogue is a file the deployment carries, and every
 * caller opens it. A reader opens it read-only; the indexer opens the one it is writing.
 */
export interface CreateDbOptions {
  /** The snapshot's path on disk. */
  path: string
  /** A page reads; only the indexer writes. */
  readOnly?: boolean
}

export type Database = Snapshot

export function createDb(options: CreateDbOptions): Database {
  return openSnapshot(options.path, { readOnly: options.readOnly !== false })
}
