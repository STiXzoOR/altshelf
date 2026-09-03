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

export type DatabaseMode = 'request' | 'indexer'

export interface CreateDbOptions {
  url: string
  mode: DatabaseMode
}

/** The read seam's database handle. `withTestDb` provides a PGlite-backed one with the same surface. */
export type Database = ReturnType<typeof drizzleHttp> | ReturnType<typeof drizzlePool>

export function createDb(options: CreateDbOptions): Database {
  if (options.mode === 'request') {
    return drizzleHttp(neon(options.url))
  }
  return drizzlePool(new Pool({ connectionString: options.url }))
}
