import { describe, expect, it } from 'vitest'
import { appStoreFactsTable } from '../../src/schema/app-store-facts.ts'
import { type TestDatabase, withTestDb } from '../../src/test.ts'
import { knownAppStoreFacts, saveAppStoreFacts, staleAppStoreFacts } from '../../src/write/app-store-facts.ts'

const NOW = new Date('2026-12-23T00:00:00Z')
const daysAgo = (days: number) => new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000)

const rows = (db: TestDatabase) => db.select().from(appStoreFactsTable).orderBy(appStoreFactsTable.bundleId)

describe('staleAppStoreFacts', () => {
  it('names what was never checked and what was checked more than seven days ago', async () => {
    await withTestDb(async (db) => {
      await saveAppStoreFacts(db, ['com.old'], new Map(), daysAgo(8))
      await saveAppStoreFacts(db, ['com.recent'], new Map(), daysAgo(6))

      expect(await staleAppStoreFacts(db, ['com.new', 'com.old', 'com.recent'], NOW)).toEqual(['com.new', 'com.old'])
    })
  })
})

describe('saveAppStoreFacts', () => {
  it('keeps the genre and the artist, and a null genre for an app that was not found', async () => {
    await withTestDb(async (db) => {
      await saveAppStoreFacts(
        db,
        ['com.found', 'com.missing'],
        new Map([['com.found', { genre: 'Music', artist: 'Someone' }]]),
        NOW
      )

      expect(await rows(db)).toEqual([
        { bundleId: 'com.found', genre: 'Music', artist: 'Someone', checkedAt: NOW },
        { bundleId: 'com.missing', genre: null, artist: null, checkedAt: NOW }
      ])
    })
  })

  it('returns only the ids whose genre changed', async () => {
    await withTestDb(async (db) => {
      const music = { genre: 'Music', artist: 'Someone' }
      const asked = ['com.kept', 'com.left', 'com.missing', 'com.moved']
      await saveAppStoreFacts(
        db,
        asked,
        new Map([
          ['com.kept', music],
          ['com.left', music],
          ['com.moved', music]
        ]),
        daysAgo(8)
      )

      const changed = await saveAppStoreFacts(
        db,
        [...asked, 'com.new'],
        new Map([
          ['com.kept', { ...music, artist: 'Renamed' }],
          ['com.moved', { ...music, genre: 'Games' }],
          ['com.new', music]
        ]),
        NOW
      )

      expect(changed).toEqual(['com.left', 'com.moved', 'com.new'])
      expect((await rows(db)).find((row) => row.bundleId === 'com.kept')?.artist).toBe('Renamed')
    })
  })

  it('leaves alone an app it was not asked about', async () => {
    await withTestDb(async (db) => {
      const facts = new Map([['com.a', { genre: 'Music', artist: 'Someone' }]])
      await saveAppStoreFacts(db, ['com.a'], facts, daysAgo(8))
      await saveAppStoreFacts(db, [], new Map(), NOW)
      expect(await rows(db)).toEqual([{ bundleId: 'com.a', genre: 'Music', artist: 'Someone', checkedAt: daysAgo(8) }])
    })
  })
})

describe('knownAppStoreFacts', () => {
  it('gives the facts by bundle id, without the apps the App Store does not have', async () => {
    await withTestDb(async (db) => {
      const music = { genre: 'Music', artist: 'Someone' }
      await saveAppStoreFacts(db, ['com.found', 'com.missing'], new Map([['com.found', music]]), NOW)

      expect(await knownAppStoreFacts(db)).toEqual(new Map([['com.found', music]]))
    })
  })
})
