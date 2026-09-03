/**
 * Two drivers, one signature.
 *
 * Neon offers an HTTP driver, which opens no connection and is right for a request-time read in a serverless
 * function, and a pooled WebSocket driver, which is right for the indexer holding one connection across hundreds of
 * writes. Using the wrong one is not a slow page but a leak: a pool opened per invocation outlives the request.
 *
 * The driver is chosen by an explicit argument and never by sniffing the environment. Sniffing is how a page ends
 * up holding a pool open because someone set a variable in the wrong place.
 */
import { neon, Pool } from '@neondatabase/serverless'
import { drizzle as drizzleHttp } from 'drizzle-orm/neon-http'
import { drizzle as drizzlePool } from 'drizzle-orm/neon-serverless'
import { drizzle as drizzleLocal } from 'drizzle-orm/node-postgres'

/**
 * `local` is a plain Postgres over the wire protocol, which Neon's own drivers cannot speak: theirs talk to Neon's
 * HTTP and WebSocket endpoints. It exists for the end-to-end suite, which needs the running application to read a
 * database that a workflow can start in a container — and for anyone running the site against a local Postgres.
 * Nothing selects it by sniffing the URL; the caller says which one it wants.
 */
export type DatabaseMode = 'request' | 'indexer' | 'local'

export interface CreateDbOptions {
  url: string
  mode: DatabaseMode
}

/** The read seam's database handle. `withTestDb` provides a PGlite-backed one with the same surface. */
export type Database = ReturnType<typeof drizzleHttp> | ReturnType<typeof drizzleLocal> | ReturnType<typeof drizzlePool>

export function createDb(options: CreateDbOptions): Database {
  if (options.mode === 'request') {
    return drizzleHttp(neon(options.url))
  }
  if (options.mode === 'local') {
    return drizzleLocal(options.url)
  }
  return drizzlePool(new Pool({ connectionString: options.url }))
}
