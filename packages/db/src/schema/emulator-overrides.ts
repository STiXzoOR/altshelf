import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

/** The registry's reviewed answers to "is this an emulator", as rows a recompute can read. */
export const emulatorOverridesTable = sqliteTable('emulator_overrides', {
  bundleId: text('bundle_id').primaryKey(),
  emulator: integer('emulator', { mode: 'boolean' }).notNull()
})
