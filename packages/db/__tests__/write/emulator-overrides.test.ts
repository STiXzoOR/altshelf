import { describe, expect, it } from 'vitest'
import { emulatorOverridesTable } from '../../src/schema/emulator-overrides.ts'
import { withTestDb } from '../../src/test.ts'
import { syncEmulatorOverrides } from '../../src/write/emulator-overrides.ts'

describe('syncEmulatorOverrides', () => {
  it('replaces the table whole, and returns the ids whose answer was added, changed or removed', async () => {
    await withTestDb(async (db) => {
      await syncEmulatorOverrides(db, { 'com.b': true, 'com.c': true, 'com.kept': false })

      const changed = await syncEmulatorOverrides(db, { 'com.a': true, 'com.c': false, 'com.kept': false })

      expect(changed).toEqual(['com.a', 'com.b', 'com.c'])
      const rows = await db.select().from(emulatorOverridesTable).orderBy(emulatorOverridesTable.bundleId)
      expect(rows).toEqual([
        { bundleId: 'com.a', emulator: true },
        { bundleId: 'com.c', emulator: false },
        { bundleId: 'com.kept', emulator: false }
      ])
    })
  })
})
