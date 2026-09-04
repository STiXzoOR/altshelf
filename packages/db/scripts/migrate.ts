/**
 * Applies the migrations to the database `DATABASE_URL` names.
 *
 * Three callers: the Vercel build step, which runs it before `next build` so a page that prerenders against the
 * database finds the columns the code expects (spec §6 — production, preview and development share one Neon
 * database, so a preview build applies a pull request's migration for everyone); the workflows, whose container
 * has nothing in it until something does this; and a developer with a local Postgres for the end-to-end suite.
 * Neon speaks the wire protocol over TLS, so the plain driver reaches it as it reaches a local database.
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
