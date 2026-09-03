import { describe, expect, it } from 'vitest'
import { versions } from '../../src/repository/versions.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { versionsTable } from '../../src/schema/versions.ts'
import { type TestDatabase, withTestDb } from '../../src/test.ts'

const SOURCE = 'a.example'
const APP = 'com.example.app'

const seedSource = async (db: TestDatabase) =>
  db.insert(sourcesTable).values({ id: SOURCE, slug: 'alpha', url: `https://${SOURCE}`, trust: 'community' })

interface SeedVersion {
  version: string
  build?: string
  position: number
  bundleId?: string
}

const seed = async (db: TestDatabase, entry: SeedVersion) =>
  db.insert(versionsTable).values({
    sourceId: SOURCE,
    bundleId: entry.bundleId ?? APP,
    version: entry.version,
    build: entry.build ?? '',
    position: entry.position
  })

describe('versions.forApp', () => {
  it('returns the feed order, latest first', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await seed(db, { version: '1.0', position: 2 })
      await seed(db, { version: '1.2', position: 0 })
      await seed(db, { version: '1.1', position: 1 })

      // `position` is the index in the feed rather than a sort of the version string: publishers use every
      // scheme there is, and "1.10" sorts before "1.9" in all of them.
      expect((await versions.forApp(db, SOURCE, APP)).map((row) => row.version)).toEqual(['1.2', '1.1', '1.0'])
    })
  })

  it('keeps two builds of one version apart', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await seed(db, { version: '1.0', build: '201', position: 0 })
      await seed(db, { version: '1.0', build: '200', position: 1 })

      expect((await versions.forApp(db, SOURCE, APP)).map((row) => row.build)).toEqual(['201', '200'])
    })
  })

  it('returns nothing for another app in the same source', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await seed(db, { version: '1.0', position: 0, bundleId: 'com.example.other' })

      expect(await versions.forApp(db, SOURCE, APP)).toEqual([])
    })
  })
})
