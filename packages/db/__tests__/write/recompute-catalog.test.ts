import { sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { appsTable } from '../../src/schema/apps.ts'
import { catalogTable } from '../../src/schema/catalog.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { type TestDatabase, withTestDb } from '../../src/test.ts'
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
  category?: string
}

const givenSource = async (db: TestDatabase, spec: SourceSpec) =>
  db.insert(sourcesTable).values({
    id: spec.id,
    slug: spec.id.replace(/\./g, '-'),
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

      const bySubtitle = await db
        .select({ bundleId: catalogTable.bundleId })
        .from(catalogTable)
        .where(sql`${catalogTable.search} @@ plainto_tsquery('simple', 'emulator')`)
      const byDeveloper = await db
        .select({ bundleId: catalogTable.bundleId })
        .from(catalogTable)
        .where(sql`${catalogTable.search} @@ plainto_tsquery('simple', 'riley')`)

      expect(bySubtitle.map((entry) => entry.bundleId)).toEqual(['com.words'])
      expect(byDeveloper.map((entry) => entry.bundleId)).toEqual(['com.words'])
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
      const count = await db.select({ count: sql<number>`count(*)::int` }).from(catalogTable)
      expect(count[0]?.count).toBe(620)
    })
  })
})
