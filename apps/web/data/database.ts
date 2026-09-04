/**
 * What the data layer needs configured, and which driver it opens with.
 *
 * Kept apart from `repository.ts` so the seam and the reads can both ask without importing each other. Nothing
 * here reads a cookie or a header, so nothing here makes a page dynamic (spec §7.2).
 */
import { createDb, type DatabaseMode } from '@altshelf/db/client'
import type { Db } from '@altshelf/db/database'
import { env } from '@/env'

/**
 * The connection string this deployment reads through.
 *
 * There is no "missing" case to handle: `env.ts` refuses to let the process start without it, which is earlier and
 * louder than a storefront rendering empty because nothing configured the database.
 */
export function databaseUrl(): string {
  return env.DATABASE_URL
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
 *
 * Read from `process.env` rather than from `env`, and deliberately: it is a switch, not a secret, and a deployment
 * that never sets it is the normal case rather than a misconfigured one.
 */
const driver = (): DatabaseMode => (process.env.ALTSHELF_DB_DRIVER === 'local' ? 'local' : 'request')

export function handle(): Db {
  memoised ??= createDb({ url: databaseUrl(), mode: driver() })
  return memoised
}
