import { eq, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { appsTable } from '../../src/schema/apps.ts'
import { catalogTable } from '../../src/schema/catalog.ts'
import { fetchLogTable } from '../../src/schema/fetch-log.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { type TestDatabase, withTestDb } from '../../src/test.ts'
import { saveAppStoreFacts } from '../../src/write/app-store-facts.ts'
import { syncCategoryOverrides } from '../../src/write/category-overrides.ts'
import { syncEmulatorOverrides } from '../../src/write/emulator-overrides.ts'
import { recomputeCatalog } from '../../src/write/recompute-catalog.ts'

type Trust = 'official' | 'developer' | 'community' | 'unverified'

interface SourceSpec {
  id: string
  trust?: Trust
  flags?: ('nsfw' | 'tweaked' | 'jailbreak')[]
  appCount?: number
}

interface AppSpec {
  sourceId: string
  bundleId: string
  name: string
  latestDate?: string
  kinds?: string[]
  category?: string
}

const givenSource = async (db: TestDatabase, spec: SourceSpec) =>
  db.insert(sourcesTable).values({
    id: spec.id,
    slug: spec.id.replaceAll('.', '-'),
    url: `https://${spec.id}`,
    trust: spec.trust ?? 'unverified',
    flags: spec.flags ?? [],
    appCount: spec.appCount ?? 1
  })

const givenApp = async (db: TestDatabase, spec: AppSpec) =>
  db.insert(appsTable).values({
    sourceId: spec.sourceId,
    bundleId: spec.bundleId,
    name: spec.name,
    category: spec.category ?? 'utilities',
    kinds: spec.kinds ?? [],
    latestDate: spec.latestDate === undefined ? null : new Date(spec.latestDate)
  })

const row = async (db: TestDatabase, bundleId: string) =>
  (await db.select().from(catalogTable)).find((candidate) => candidate.bundleId === bundleId)

describe('recomputeCatalog', () => {
  it('creates one row per bundle id, however many sources carry it', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'a.example' })
      await givenSource(db, { id: 'b.example' })
      await givenApp(db, { sourceId: 'a.example', bundleId: 'com.x', name: 'X' })
      await givenApp(db, { sourceId: 'b.example', bundleId: 'com.x', name: 'X' })

      await recomputeCatalog(db, ['com.x'])

      expect(await db.select().from(catalogTable)).toHaveLength(1)
      expect((await row(db, 'com.x'))?.sourceCount).toBe(2)
    })
  })

  it('prefers the higher trust rank for a bundle carried by two sources', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'community.example', trust: 'community' })
      await givenSource(db, { id: 'developer.example', trust: 'developer' })
      await givenApp(db, { sourceId: 'community.example', bundleId: 'com.x', name: 'Community copy' })
      await givenApp(db, { sourceId: 'developer.example', bundleId: 'com.x', name: 'Developer copy' })

      await recomputeCatalog(db, ['com.x'])

      const entry = await row(db, 'com.x')
      expect(entry?.canonicalSourceId).toBe('developer.example')
      expect(entry?.name, "the canonical listing's text is what shows").toBe('Developer copy')
    })
  })

  it('prefers a copy that something installs over a newer one that nobody can tell how to', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'known.example' })
      await givenSource(db, { id: 'unknown.example', appCount: 500 })
      const app = { bundleId: 'com.x', name: 'X' }
      await givenApp(db, { ...app, sourceId: 'known.example', latestDate: '2026-01-01', kinds: ['ipa'] })
      await givenApp(db, { ...app, sourceId: 'unknown.example', latestDate: '2026-06-01', kinds: [] })
      await recomputeCatalog(db, ['com.x'])

      expect((await row(db, 'com.x'))?.canonicalSourceId).toBe('known.example')
    })
  })

  it('still prefers the higher trust, whatever is known of its copy', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'official.example', trust: 'official' })
      await givenSource(db, { id: 'other.example' })
      const app = { bundleId: 'com.x', name: 'X' }
      await givenApp(db, { ...app, sourceId: 'official.example', kinds: [] })
      await givenApp(db, { ...app, sourceId: 'other.example', kinds: ['ipa'] })
      await recomputeCatalog(db, ['com.x'])

      expect((await row(db, 'com.x'))?.canonicalSourceId).toBe('official.example')
    })
  })

  describe('with a copy dated in the future', () => {
    const RUN = new Date('2026-12-23T20:45:00.000Z')
    const app = { bundleId: 'com.x', name: 'X', kinds: ['ipa'] }

    const given = async (db: TestDatabase, ahead: string, real?: string) => {
      await givenSource(db, { id: 'ahead.example', appCount: 500 })
      await givenSource(db, { id: 'real.example' })
      await db.update(sourcesTable).set({ lastFetchedAt: RUN })
      await givenApp(db, { ...app, sourceId: 'ahead.example', latestDate: ahead })
      await givenApp(db, { ...app, sourceId: 'real.example', ...(real === undefined ? {} : { latestDate: real }) })
      await recomputeCatalog(db, ['com.x'])
      return row(db, 'com.x')
    }

    it('recommends the newest real one, and dates the app by it', async () => {
      await withTestDb(async (db) => {
        expect(await given(db, '2099-01-01', '2026-12-16')).toMatchObject({
          canonicalSourceId: 'real.example',
          latestDate: new Date('2026-12-16')
        })
      })
    })

    it('takes a date up to a day ahead for a time zone, as every list does', async () => {
      await withTestDb(async (db) => {
        expect((await given(db, '2026-12-24', '2026-12-16'))?.canonicalSourceId).toBe('ahead.example')
      })
    })

    it('counts it as no date, and keeps it when there is no other', async () => {
      await withTestDb(async (db) => {
        // Neither has a date that counts, so the source with more apps is recommended.
        expect(await given(db, '2099-01-01')).toMatchObject({
          canonicalSourceId: 'ahead.example',
          latestDate: new Date('2099-01-01')
        })
      })
    })
  })

  describe('with a source that stopped answering', () => {
    /** The run's own time, and nothing to do with today's date. */
    const RUN = new Date('2026-12-23T20:45:00.000Z')
    const YESTERDAY = new Date('2026-12-22T20:45:00.000Z')
    const SEPTEMBER = new Date('2026-09-07T20:06:00.000Z')
    const app = { bundleId: 'com.x', name: 'X', kinds: ['ipa'] }

    /** One that answered this run, and one with the newer version that last answered then and has failed since. */
    const given = async (db: TestDatabase, last: Date, trust: Trust = 'unverified', failures = 2) => {
      await givenSource(db, { id: 'answers.example' })
      await givenSource(db, { id: 'silent.example', trust, appCount: 500 })
      await db.update(sourcesTable).set({ lastFetchedAt: RUN })
      await db
        .update(sourcesTable)
        .set({ status: 'error', consecutiveFailures: failures })
        .where(eq(sourcesTable.id, 'silent.example'))
      await db.insert(fetchLogTable).values([
        { sourceId: 'answers.example', at: RUN, status: 'unchanged' },
        { sourceId: 'silent.example', at: last, status: 'ok' },
        { sourceId: 'silent.example', at: RUN, status: 'timeout' }
      ])
      await givenApp(db, { ...app, sourceId: 'answers.example', latestDate: '2026-01-01' })
      await givenApp(db, { ...app, sourceId: 'silent.example', latestDate: '2026-06-01' })
    }

    it('recommends the copy of one that answers over a newer one of a source silent since September', async () => {
      await withTestDb(async (db) => {
        await given(db, SEPTEMBER)
        await recomputeCatalog(db, ['com.x'])

        expect((await row(db, 'com.x'))?.canonicalSourceId).toBe('answers.example')
      })
    })

    it('changes nothing for one that failed once after a gap in the runs themselves', async () => {
      await withTestDb(async (db) => {
        await given(db, SEPTEMBER, 'unverified', 1)
        await recomputeCatalog(db, ['com.x'])

        expect((await row(db, 'com.x'))?.canonicalSourceId).toBe('silent.example')
      })
    })

    it('changes nothing in a snapshot that no run has written to', async () => {
      await withTestDb(async (db) => {
        await given(db, SEPTEMBER, 'unverified', 0)
        await db.update(sourcesTable).set({ lastFetchedAt: null, status: 'never' })
        await db.delete(fetchLogTable)
        await recomputeCatalog(db, ['com.x'])

        expect((await row(db, 'com.x'))?.canonicalSourceId).toBe('silent.example')
      })
    })

    it('changes nothing for one that failed since yesterday', async () => {
      await withTestDb(async (db) => {
        await given(db, YESTERDAY)
        await recomputeCatalog(db, ['com.x'])

        expect((await row(db, 'com.x'))?.canonicalSourceId).toBe('silent.example')
      })
    })

    it('still prefers the higher trust, and then a copy that installs', async () => {
      await withTestDb(async (db) => {
        await given(db, SEPTEMBER, 'official')
        await recomputeCatalog(db, ['com.x'])
        expect((await row(db, 'com.x'))?.canonicalSourceId).toBe('silent.example')
      })
      await withTestDb(async (db) => {
        await given(db, SEPTEMBER)
        await db.update(appsTable).set({ kinds: [] }).where(eq(appsTable.sourceId, 'answers.example'))
        await recomputeCatalog(db, ['com.x'])
        expect((await row(db, 'com.x'))?.canonicalSourceId).toBe('silent.example')
      })
    })
  })

  it('breaks a trust tie on the newer latest version date', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'old.example', trust: 'community' })
      await givenSource(db, { id: 'new.example', trust: 'community' })
      await givenApp(db, { sourceId: 'old.example', bundleId: 'com.x', name: 'Old', latestDate: '2026-01-01' })
      await givenApp(db, { sourceId: 'new.example', bundleId: 'com.x', name: 'New', latestDate: '2026-09-01' })

      await recomputeCatalog(db, ['com.x'])

      expect((await row(db, 'com.x'))?.canonicalSourceId).toBe('new.example')
    })
  })

  it('breaks a date tie on the source carrying more apps', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'small.example', trust: 'community', appCount: 2 })
      await givenSource(db, { id: 'big.example', trust: 'community', appCount: 90 })
      await givenApp(db, { sourceId: 'small.example', bundleId: 'com.x', name: 'Small', latestDate: '2026-09-01' })
      await givenApp(db, { sourceId: 'big.example', bundleId: 'com.x', name: 'Big', latestDate: '2026-09-01' })

      await recomputeCatalog(db, ['com.x'])

      expect((await row(db, 'com.x'))?.canonicalSourceId).toBe('big.example')
    })
  })

  // An app is as flagged as the most flagged source offering it. Taking only the canonical source's flags would let
  // a clean developer listing hide that the same app is also carried by a piracy source.
  it('unions the flags of every carrying source', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'clean.example', trust: 'developer', flags: [] })
      await givenSource(db, { id: 'dirty.example', trust: 'community', flags: ['tweaked', 'nsfw'] })
      await givenApp(db, { sourceId: 'clean.example', bundleId: 'com.x', name: 'X' })
      await givenApp(db, { sourceId: 'dirty.example', bundleId: 'com.x', name: 'X' })

      await recomputeCatalog(db, ['com.x'])

      expect((await row(db, 'com.x'))?.flags.toSorted()).toEqual(['nsfw', 'tweaked'])
    })
  })

  it('records the best trust rank, so browse can filter on it', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'official.example', trust: 'official' })
      await givenApp(db, { sourceId: 'official.example', bundleId: 'com.x', name: 'X' })

      await recomputeCatalog(db, ['com.x'])

      expect((await row(db, 'com.x'))?.minTrustRank).toBe(0)
    })
  })

  it('never lists a blocked source as canonical, or counts it', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'good.example', trust: 'community' })
      await db.insert(sourcesTable).values({
        id: 'blocked.example',
        slug: 'blocked',
        url: 'https://blocked.example',
        trust: 'official',
        blocked: true
      })
      await givenApp(db, { sourceId: 'good.example', bundleId: 'com.x', name: 'Good' })
      await givenApp(db, { sourceId: 'blocked.example', bundleId: 'com.x', name: 'Blocked' })

      await recomputeCatalog(db, ['com.x'])

      const entry = await row(db, 'com.x')
      expect(entry?.canonicalSourceId).toBe('good.example')
      expect(entry?.sourceCount).toBe(1)
    })
  })

  it('removes a catalog row once no source carries the app any more', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'a.example' })
      await givenApp(db, { sourceId: 'a.example', bundleId: 'com.x', name: 'X' })
      await recomputeCatalog(db, ['com.x'])

      await db.delete(appsTable)
      await recomputeCatalog(db, ['com.x'])

      expect(await db.select().from(catalogTable)).toHaveLength(0)
    })
  })
})

describe('recomputeCatalog and the canonical listing’s words and artwork', () => {
  it('copies the subtitle, the developer and the screenshots from the canonical listing', async () => {
    // Review pass, 2026-09-04: the hub's lockups had no second line and its Featured cards no artwork, because
    // the catalogue carried only the name. A lockup is a name and a line under it (§19.6).
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'a.example', trust: 'official' })
      await db.insert(appsTable).values({
        sourceId: 'a.example',
        bundleId: 'com.words',
        name: 'Words',
        subtitle: 'A line under the name',
        developer: 'Someone',
        screenshots: [{ url: 'https://example.invalid/shot.png', width: 1170, height: 2532, device: 'iphone' }]
      })

      await recomputeCatalog(db, ['com.words'])
      const found = await row(db, 'com.words')

      expect(found?.subtitle).toBe('A line under the name')
      expect(found?.developer).toBe('Someone')
      expect(found?.screenshots).toEqual([
        { url: 'https://example.invalid/shot.png', width: 1170, height: 2532, device: 'iphone' }
      ])
    })
  })

  it('finds an app by its subtitle or its developer, as a source’s own listing does', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'a.example', trust: 'official' })
      await db.insert(appsTable).values({
        sourceId: 'a.example',
        bundleId: 'com.words',
        name: 'Words',
        subtitle: 'Emulator',
        developer: 'Riley'
      })
      await recomputeCatalog(db, ['com.words'])

      // The FTS5 index follows the catalogue through its triggers (ADR 0044), so a recompute leaves it true.
      const matching = async (word: string) =>
        (
          await db.all<[string]>(
            sql`select c.bundle_id from catalog_fts f join catalog c on c.rowid = f.rowid where catalog_fts match ${word}`
          )
        ).map(([bundleId]) => bundleId)

      expect(await matching('emulator')).toEqual(['com.words'])
      expect(await matching('riley')).toEqual(['com.words'])
    })
  })
})

describe('recomputeCatalog over the whole catalogue', () => {
  it('recomputes more bundle ids than one batch holds in one call, so a full run stays one call', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'big.example' })
      const bundleIds = Array.from({ length: 620 }, (_, index) => `com.big.app${index}`)
      await db
        .insert(appsTable)
        .values(bundleIds.map((bundleId) => ({ sourceId: 'big.example', bundleId, name: bundleId, category: 'games' })))

      expect(await recomputeCatalog(db, bundleIds)).toBe(620)
      const count = await db.select({ count: sql<number>`count(*)` }).from(catalogTable)
      expect(count[0]?.count).toBe(620)
    })
  })
})

describe('recomputeCatalog and what it decides', () => {
  it('takes the App Store’s genre for an app whose only feed never says', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'a.example' })
      await givenApp(db, {
        sourceId: 'a.example',
        bundleId: 'com.google.ios.youtube',
        name: 'YouTube',
        category: 'other'
      })
      await saveAppStoreFacts(
        db,
        ['com.google.ios.youtube'],
        new Map([['com.google.ios.youtube', { genre: 'Photo & Video', artist: 'Google' }]]),
        new Date()
      )

      await recomputeCatalog(db, ['com.google.ios.youtube'])

      expect(await row(db, 'com.google.ios.youtube')).toMatchObject({
        category: 'photo-video',
        categoryFrom: 'app-store'
      })
    })
  })

  it('lets a reviewed override beat a feed’s games, on a row that already exists', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'a.example' })
      await givenApp(db, { sourceId: 'a.example', bundleId: 'com.x', name: 'X', category: 'games' })
      await recomputeCatalog(db, ['com.x'])
      expect(await row(db, 'com.x')).toMatchObject({ category: 'games', categoryFrom: 'feed' })

      await syncCategoryOverrides(db, { 'com.x': 'utilities' })
      await recomputeCatalog(db, ['com.x'])

      expect(await row(db, 'com.x')).toMatchObject({ category: 'utilities', categoryFrom: 'override' })
    })
  })

  it('borrows the category from a source that is not the canonical one', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'developer.example', trust: 'developer' })
      await givenSource(db, { id: 'community.example', trust: 'community' })
      await givenApp(db, { sourceId: 'developer.example', bundleId: 'com.x', name: 'X', category: 'other' })
      await givenApp(db, { sourceId: 'community.example', bundleId: 'com.x', name: 'X', category: 'social' })

      await recomputeCatalog(db, ['com.x'])

      expect(await row(db, 'com.x')).toMatchObject({ category: 'social', categoryFrom: 'other-source' })
    })
  })

  // In the snapshot of 2026-12-23 one source gives 359 apps the same subtitle, an invitation to its Telegram group.
  // Read as a description, it made a VPN, a calculator and a scanner social.
  it('reads nothing into a subtitle a source gives to ten apps or more', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'a.example' })
      const stamped = Array.from({ length: 10 }, (_, index) => `com.stamped${index}`)
      await db.insert(appsTable).values([
        ...stamped.map((bundleId) => ({
          sourceId: 'a.example',
          bundleId,
          name: 'Scanner',
          subtitle: 'Join our group on Telegram',
          category: 'other'
        })),
        {
          sourceId: 'a.example',
          bundleId: 'com.own',
          name: 'Swiftgram',
          subtitle: 'A Telegram client',
          category: 'other'
        }
      ])

      await recomputeCatalog(db, [...stamped, 'com.own'])

      expect((await row(db, 'com.stamped0'))?.category).toBe('other')
      expect((await row(db, 'com.stamped0'))?.subtitle).toBe('Join our group on Telegram')
      expect((await row(db, 'com.own'))?.category).toBe('social')
    })
  })

  it('leaves the listing’s own category as the feed declared it', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'a.example' })
      await givenApp(db, { sourceId: 'a.example', bundleId: 'com.x', name: 'PSP emulator', category: 'other' })

      await recomputeCatalog(db, ['com.x'])

      expect((await row(db, 'com.x'))?.category).toBe('games')
      expect((await db.select().from(appsTable))[0]?.category).toBe('other')
    })
  })

  it('marks an emulator, and a reviewer can say it is not one', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'a.example' })
      await db.insert(appsTable).values({
        sourceId: 'a.example',
        bundleId: 'com.x',
        name: 'Delta',
        description: 'Delta is an all-in-one emulator.',
        category: 'games'
      })
      await givenApp(db, { sourceId: 'a.example', bundleId: 'com.y', name: 'Chess', category: 'games' })

      await recomputeCatalog(db, ['com.x', 'com.y'])
      expect((await row(db, 'com.x'))?.emulator).toBe(true)
      expect((await row(db, 'com.y'))?.emulator).toBe(false)

      await syncEmulatorOverrides(db, { 'com.x': false })
      await recomputeCatalog(db, ['com.x'])
      expect((await row(db, 'com.x'))?.emulator).toBe(false)
    })
  })
})

describe('recomputeCatalog and the labels of the recommended copy', () => {
  it('labels an app mature when its feed says so, though no reviewer has', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'a.example' })
      await db.update(sourcesTable).set({ feedNsfw: true })
      await givenApp(db, { sourceId: 'a.example', bundleId: 'com.x', name: 'X' })

      await recomputeCatalog(db, ['com.x'])

      expect(await row(db, 'com.x')).toMatchObject({ labels: ['mature'], flags: [] })
    })
  })

  // The official Delta was labelled "Tweaked · Jailbreak" because other sources carry changed copies (ADR 0047).
  it('takes every label from the canonical copy, and none from the other carriers', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'developer.example', trust: 'developer' })
      await givenSource(db, { id: 'community.example', trust: 'community', flags: ['tweaked', 'nsfw'] })
      await db.insert(appsTable).values([
        { sourceId: 'developer.example', bundleId: 'com.x', name: 'X', kinds: ['pal'], beta: true },
        {
          sourceId: 'community.example',
          bundleId: 'com.x',
          name: 'X',
          kinds: ['ipa'],
          patreon: { terms: { pledge: 3 } }
        }
      ])

      await recomputeCatalog(db, ['com.x'])

      expect((await row(db, 'com.x'))?.labels).toEqual(['beta', 'pal-only'])
    })
  })

  // An upgrade forgets every hash, and a feed that is offline on the next run has still not said whether it is nsfw.
  it('stays mature by the carriers’ flags until the canonical feed has been read again', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'developer.example', trust: 'developer' })
      await givenSource(db, { id: 'community.example', trust: 'community', flags: ['tweaked', 'nsfw'] })
      await db.update(sourcesTable).set({ lastChangedAt: new Date('2026-09-01T00:00:00Z') })
      await givenApp(db, { sourceId: 'developer.example', bundleId: 'com.x', name: 'X' })
      await givenApp(db, { sourceId: 'community.example', bundleId: 'com.x', name: 'X' })

      await recomputeCatalog(db, ['com.x'])
      expect((await row(db, 'com.x'))?.labels).toEqual(['mature'])

      await db.update(sourcesTable).set({ contentHash: 'read' })
      await recomputeCatalog(db, ['com.x'])
      expect((await row(db, 'com.x'))?.labels).toEqual([])
    })
  })

  it('does not call an unread app mature when no carrier is flagged for it', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'a.example', flags: ['tweaked'] })
      await db.update(sourcesTable).set({ lastChangedAt: new Date('2026-09-01T00:00:00Z') })
      await givenApp(db, { sourceId: 'a.example', bundleId: 'com.x', name: 'X' })

      await recomputeCatalog(db, ['com.x'])

      expect((await row(db, 'com.x'))?.labels).toEqual(['tweaked'])
    })
  })

  it('writes the labels again on a row that already exists', async () => {
    await withTestDb(async (db) => {
      await givenSource(db, { id: 'a.example', flags: ['tweaked'] })
      await givenApp(db, { sourceId: 'a.example', bundleId: 'com.x', name: 'X' })
      await recomputeCatalog(db, ['com.x'])
      expect((await row(db, 'com.x'))?.labels).toEqual(['tweaked'])

      await db.update(sourcesTable).set({ flags: [] })
      await recomputeCatalog(db, ['com.x'])

      expect((await row(db, 'com.x'))?.labels).toEqual([])
    })
  })
})
