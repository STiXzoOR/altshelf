/**
 * Applies the migrations to a plain Postgres.
 *
 * The production database is migrated by the deploy step against Neon; this is for a database a workflow or a
 * developer started locally — the end-to-end suite needs one the running application can read, and a container
 * has nothing in it until something does this.
 */
import { migrate } from 'drizzle-orm/node-postgres/migrator'
import { join } from 'node:path'
import { createDb } from '../src/client.ts'

const url = process.env['DATABASE_URL']
if (url === undefined || url === '') {
  throw new Error('DATABASE_URL is not set')
}

const db = createDb({ url, mode: 'local' })
await migrate(db, { migrationsFolder: join(import.meta.dirname, '../migrations') })
console.log('migrated')
process.exit(0)
