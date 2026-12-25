/** Makes the `emulator_overrides` table agree with the registry file, as `category-overrides.ts` does for its own. */
import type { Db } from '../database.ts'
import { emulatorOverridesTable } from '../schema/emulator-overrides.ts'
import { changedOverrides } from './changed-overrides.ts'

export async function syncEmulatorOverrides(db: Db, overrides: Readonly<Record<string, boolean>>): Promise<string[]> {
  const rows = await db.select().from(emulatorOverridesTable)
  const before = new Map(rows.map((row) => [row.bundleId, row.emulator]))
  const after = new Map(Object.entries(overrides))

  await db.delete(emulatorOverridesTable)
  if (after.size > 0) {
    await db.insert(emulatorOverridesTable).values([...after].map(([bundleId, emulator]) => ({ bundleId, emulator })))
  }

  return changedOverrides(before, after)
}
