/**
 * What the data layer needs configured, and the one error that means it is not.
 *
 * Kept apart from `repository.ts` so the seam and the reads can both ask without importing each other. The check is
 * a read of `process.env`, never of a cookie or a header, so nothing here makes a page dynamic (spec §7.2).
 */
import { createDb, type DatabaseMode } from '@altshelf/db/client'
import type { Db } from '@altshelf/db/database'

/** A deployment that cannot work, discovered at the seam rather than at the query. */
export class ConfigurationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ConfigurationError'
  }
}

/**
 * @throws {ConfigurationError} when no database is configured. A storefront that renders empty because nothing set
 * this reads as a source with no apps, which is a support question; failing loudly is the cheaper failure.
 */
export function databaseUrl(): string {
  const url = process.env.DATABASE_URL
  if (url === undefined || url === '') {
    throw new ConfigurationError('DATABASE_URL is not set, so there is no catalogue to read')
  }
  return url
}

/**
 * The handle a request-time read uses.
 *
 * The HTTP driver, never the pooled one: a pool opened inside a serverless function outlives the request that
 * opened it, which is a leak rather than a slow page (`docs/patterns/data.md`). The cron route picks the pooled
 * driver for itself, because one run makes hundreds of writes.
 *
 * Memoised because `neon()` opens no connection — this costs nothing until a query runs, and building one per
 * cached call would be one object per request for no reason.
 */
let memoised: Db | undefined

/**
 * Which driver to open with.
 *
 * `request` in every deployment. `local` is a plain Postgres over the wire protocol, which Neon's drivers cannot
 * speak, and exists for the end-to-end suite and for running the site against a database on your own machine. It
 * is an explicit variable rather than a guess from the URL's shape, because picking a driver by sniffing is how a
 * page ends up holding a connection pool open in a serverless function.
 */
const driver = (): DatabaseMode => (process.env.ALTSHELF_DB_DRIVER === 'local' ? 'local' : 'request')

export function handle(): Db {
  memoised ??= createDb({ url: databaseUrl(), mode: driver() })
  return memoised
}
