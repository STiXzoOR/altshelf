import { join } from 'node:path'
import type { Db } from '@altshelf/db/database'
import { openSnapshot } from '@altshelf/db/snapshot/open'

/**
 * The catalogue, opened (ADR 0044).
 *
 * There is no connection and no pool: the catalogue is a SQLite file the deployment carries, opened read-only and
 * memory-mapped once for the life of the process. A page's reads cost under three milliseconds, which is why
 * nothing on a page waits behind a boundary any more (§7.2).
 *
 * The path is resolved from the working directory rather than from this module, because Next moves server modules
 * into its own bundle and the file is traced in beside the deployment's root (`outputFileTracingIncludes`).
 */
const DEFAULT_PATH = 'catalogue.db'

export function snapshotPath(): string {
  const named = process.env['ALTSHELF_SNAPSHOT']

  return named === undefined || named === '' ? join(process.cwd(), DEFAULT_PATH) : named
}

let memoised: Db | undefined

export function handle(): Db {
  memoised ??= openSnapshot(snapshotPath(), { readOnly: true })

  return memoised
}
