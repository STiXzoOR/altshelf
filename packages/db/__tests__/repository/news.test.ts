import { describe, expect, it } from 'vitest'
import { news } from '../../src/repository/news.ts'
import { newsTable } from '../../src/schema/news.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { type TestDatabase, withTestDb } from '../../src/test.ts'

const SOURCE = 'a.example'

const seedSource = async (db: TestDatabase) =>
  db.insert(sourcesTable).values({ id: SOURCE, slug: 'alpha', url: `https://${SOURCE}`, trust: 'community' })

const seed = async (db: TestDatabase, identifier: string, date: Date | null) =>
  db.insert(newsTable).values({ sourceId: SOURCE, identifier, title: identifier, date })

describe('news.forSource', () => {
  it('returns the newest item first', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await seed(db, 'older', new Date('2026-01-01T00:00:00.000Z'))
      await seed(db, 'newest', new Date('2026-09-01T00:00:00.000Z'))
      await seed(db, 'middle', new Date('2026-05-01T00:00:00.000Z'))

      expect((await news.forSource(db, SOURCE)).map((row) => row.identifier)).toEqual(['newest', 'middle', 'older'])
    })
  })

  // Postgres sorts nulls first in a descending order, which would put an item nobody dated above today's.
  it('puts an undated item last rather than first', async () => {
    await withTestDb(async (db) => {
      await seedSource(db)
      await seed(db, 'undated', null)
      await seed(db, 'dated', new Date('2026-01-01T00:00:00.000Z'))

      expect((await news.forSource(db, SOURCE)).map((row) => row.identifier)).toEqual(['dated', 'undated'])
    })
  })
})
