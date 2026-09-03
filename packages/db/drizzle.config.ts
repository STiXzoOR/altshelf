import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './src/schema/*.ts',
  out: './migrations',
  dialect: 'postgresql',
  // Only `drizzle-kit push` and `studio` need credentials; `generate` reads the schema and writes SQL. The indexer
  // and the Vercel build step are what actually apply them.
  dbCredentials: { url: process.env['DATABASE_URL'] ?? 'postgres://localhost/unused' },
  strict: true,
  verbose: true
})
