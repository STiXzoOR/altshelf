import { eq, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { appStoreFactsTable } from '@altshelf/db/schema/app-store-facts'
import { appsTable } from '@altshelf/db/schema/apps'
import { catalogTable } from '@altshelf/db/schema/catalog'
import { fetchLogTable } from '@altshelf/db/schema/fetch-log'
import { sourcesTable } from '@altshelf/db/schema/sources'
import { type TestDatabase, withTestDb } from '@altshelf/db/test'
import { saveAppStoreFacts } from '@altshelf/db/write/app-store-facts'
import { syncRegistry } from '@altshelf/db/write/sync-registry'
import type { FetchOutcome } from '../src/fetcher.ts'
import { indexAll, type IndexDeps } from '../src/run.ts'

const NOW = new Date('2026-09-03T00:00:00Z')

const feed = (name: string, bundleIds: string[]) =>
  JSON.stringify({
    name,
    apps: bundleIds.map((bundleId) => ({
      bundleIdentifier: bundleId,
      name: bundleId,
      versions: [{ version: '1.0', date: '2026-09-01', downloadURL: `https://x.example/${bundleId}.ipa`, size: 1 }]
    }))
  })

const ok = (body: string, hash = 'hash-one'): FetchOutcome => ({
  status: 'ok',
  url: 'https://a.example',
  httpStatus: 200,
  bytes: new TextEncoder().encode(body),
  contentHash: hash,
  etag: 'W/"one"',
  lastModified: null,
  durationMs: 3
})

const entry = (slug: string) => ({
  id: `${slug}.example`,
  slug,
  url: `https://${slug}.example`,
  trust: 'unverified' as const,
  flags: [],
  origins: ['seed'],
  blocked: false
})

interface Harness {
  deps: IndexDeps
  invalidated: string[]
  requested: { url: string; etag: string | null }[]
}

/** `indexAll` no longer syncs the registry, so the harness seeds the rows `pnpm registry:sync` would have written. */
const harness = async (
  db: TestDatabase,
  entries: ReturnType<typeof entry>[],
  outcomes: FetchOutcome[]
): Promise<Harness> => {
  await syncRegistry(db, entries)

  const invalidated: string[] = []
  const requested: { url: string; etag: string | null }[] = []
  let call = 0

  return {
    invalidated,
    requested,
    deps: {
      db,
      entries,
      now: () => NOW,
      invalidate: (tag: string) => {
        invalidated.push(tag)
      },
      fetchFeed: async (url, options) => {
        requested.push({ url, etag: options?.etag ?? null })
        const outcome = outcomes[call] ?? outcomes.at(-1)
        call += 1
        return outcome as FetchOutcome
      }
    }
  }
}

describe('indexAll', () => {
  it('writes a source the registry has but the database has never seen', async () => {
    await withTestDb(async (db) => {
      const test = await harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']))])

      const report = await indexAll(test.deps)

      expect(report.attempted).toBe(1)
      expect(report.ok).toBe(1)
      const rows = await db.select().from(sourcesTable)
      expect(rows[0]?.name).toBe('Alpha')
      expect(rows[0]?.appCount).toBe(1)
    })
  })

  it('publishes every source when one feed gives a size past what a number holds', async () => {
    await withTestDb(async (db) => {
      const odd = feed('Alpha', ['com.a']).replaceAll('"size":1}', '"size":100000000000000000}')
      expect(odd).toContain('100000000000000000')
      const test = await harness(db, [entry('alpha'), entry('beta')], [ok(odd), ok(feed('Beta', ['com.b']), 'two')])

      const report = await indexAll(test.deps)

      expect(report.ok).toBe(2)
      const apps = await db.select().from(catalogTable)
      expect(apps.map((app) => app.bundleId).toSorted()).toEqual(['com.a', 'com.b'])
    })
  })

  it('sends the stored validator on the next run and treats 304 as a success that changed nothing', async () => {
    await withTestDb(async (db) => {
      const first = await harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']))])
      await indexAll(first.deps)

      const second = await harness(db, [entry('alpha')], [{ status: 'unchanged', httpStatus: 304, durationMs: 1 }])
      const report = await indexAll(second.deps)

      expect(second.requested[0]?.etag, 'the etag from the first run is sent back').toBe('W/"one"')
      expect(report.unchanged).toBe(1)
      expect(report.ok).toBe(0)
    })
  })

  it('invalidates only the tags of the sources that changed', async () => {
    await withTestDb(async (db) => {
      const first = await harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']))])
      await indexAll(first.deps)
      // The slug, not the id. Every page tags itself `source:<slug>`; invalidating `source:<id>` matches
      // nothing, so the source updates, the page keeps serving what it had, and nothing fails.
      expect(first.invalidated).toEqual(['source:alpha'])

      const second = await harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']), 'hash-one')])
      await indexAll(second.deps)
      expect(second.invalidated, 'the body did not change, so no page needs rebuilding').toEqual([])
    })
  })

  // A quarter of feeds are offline at any moment. A run that stopped at the first failure would never finish.
  it('records a failure and keeps going', async () => {
    await withTestDb(async (db) => {
      const test = await harness(
        db,
        [entry('dead'), entry('alive')],
        [{ status: 'error', reason: 'dns', message: 'ENOTFOUND', durationMs: 1 }, ok(feed('Alive', ['com.b']))]
      )

      const report = await indexAll(test.deps)

      expect(report.failed).toBe(1)
      expect(report.ok).toBe(1)
      const dead = await db.select().from(sourcesTable).where(eq(sourcesTable.id, 'dead.example'))
      expect(dead[0]?.status).toBe('error')
      expect(dead[0]?.error).toContain('ENOTFOUND')
      expect(dead[0]?.consecutiveFailures).toBe(1)
    })
  })

  it('backs a repeatedly failing source further off each time', async () => {
    await withTestDb(async (db) => {
      const failure: FetchOutcome = { status: 'error', reason: 'dns', message: 'ENOTFOUND', durationMs: 1 }
      await indexAll((await harness(db, [entry('dead')], [failure])).deps)
      const afterOne = (await db.select().from(sourcesTable))[0]?.nextFetchAt
      await indexAll((await harness(db, [entry('dead')], [failure])).deps)
      const afterTwo = (await db.select().from(sourcesTable))[0]?.nextFetchAt

      expect((afterTwo?.getTime() ?? 0) > (afterOne?.getTime() ?? 0)).toBe(true)
    })
  })

  it('clears the failure count when a source recovers', async () => {
    await withTestDb(async (db) => {
      await indexAll(
        (await harness(db, [entry('flaky')], [{ status: 'error', reason: 'dns', message: 'x', durationMs: 1 }])).deps
      )
      await indexAll((await harness(db, [entry('flaky')], [ok(feed('Flaky', ['com.c']))])).deps)

      const rows = await db.select().from(sourcesTable)
      expect(rows[0]?.consecutiveFailures).toBe(0)
      expect(rows[0]?.status).toBe('ok')
      expect(rows[0]?.error).toBeNull()
    })
  })

  it('never fetches a blocked source', async () => {
    await withTestDb(async (db) => {
      const test = await harness(db, [{ ...entry('gone'), blocked: true }], [ok(feed('Gone', []))])

      const report = await indexAll(test.deps)

      expect(test.requested).toEqual([])
      expect(report.attempted).toBe(0)
    })
  })

  it('records a row in the fetch log whether or not anything changed', async () => {
    await withTestDb(async (db) => {
      await indexAll((await harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']))])).deps)
      const log = await db.all<[number]>(sql`select count(*) from fetch_log`)
      expect(log[0]?.[0]).toBe(1)
    })
  })

  it('keeps ninety days of the log, and each source’s newest answer however old', async () => {
    await withTestDb(async (db) => {
      const dead: FetchOutcome = { status: 'error', reason: 'dns', message: 'ENOTFOUND', durationMs: 1 }
      const test = await harness(db, [entry('silent'), entry('alive')], [dead, ok(feed('Alive', ['com.a']))])
      const daysAgo = (days: number) => new Date(NOW.getTime() - days * 86_400_000)
      await db.insert(fetchLogTable).values([
        { sourceId: 'silent.example', at: daysAgo(200), status: 'ok' },
        { sourceId: 'silent.example', at: daysAgo(150), status: 'unchanged' },
        { sourceId: 'silent.example', at: daysAgo(120), status: 'dns' },
        { sourceId: 'silent.example', at: daysAgo(89), status: 'dns' },
        { sourceId: 'alive.example', at: daysAgo(91), status: 'ok' },
        { sourceId: 'alive.example', at: daysAgo(90), status: 'ok' }
      ])

      await indexAll({ ...test.deps, concurrency: 1 })

      const kept = await db.select().from(fetchLogTable).orderBy(fetchLogTable.sourceId, fetchLogTable.at)
      expect(kept.map((row) => [row.sourceId, row.at, row.status])).toEqual([
        ['alive.example', daysAgo(90), 'ok'],
        ['alive.example', NOW, 'ok'],
        ['silent.example', daysAgo(150), 'unchanged'],
        ['silent.example', daysAgo(89), 'dns'],
        ['silent.example', NOW, 'dns']
      ])
    })
  })

  it('reports how long the whole run took', async () => {
    await withTestDb(async (db) => {
      const report = await indexAll((await harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']))])).deps)
      expect(report.durationMs).toBeGreaterThanOrEqual(0)
    })
  })
})

describe('indexAll concurrency', () => {
  // 285 sources, roughly a third of them offline and costing the full 15-second timeout, cannot fit a 300-second
  // cron budget one at a time. Measured against production: 557s cold and 74s in steady state at eight at once.
  it('fetches several sources at once, up to the limit it is given', async () => {
    await withTestDb(async (db) => {
      let inFlight = 0
      let peak = 0
      const entries = Array.from({ length: 12 }, (_, index) => entry(`s${index}`))
      const test = await harness(db, entries, [ok(feed('S', ['com.s']))])

      await indexAll({
        ...test.deps,
        concurrency: 4,
        fetchFeed: async () => {
          inFlight += 1
          peak = Math.max(peak, inFlight)
          await new Promise((resolve) => setTimeout(resolve, 10))
          inFlight -= 1
          return ok(feed('S', ['com.s']))
        }
      })

      expect(peak).toBeGreaterThan(1)
      expect(peak, 'and never more than asked for').toBeLessThanOrEqual(4)
    })
  })

  it('still attempts every source when running concurrently', async () => {
    await withTestDb(async (db) => {
      const entries = Array.from({ length: 12 }, (_, index) => entry(`s${index}`))
      const test = await harness(db, entries, [ok(feed('S', ['com.s']))])
      const seen = new Set<string>()

      const report = await indexAll({
        ...test.deps,
        concurrency: 5,
        fetchFeed: async (url: string) => {
          seen.add(url)
          return ok(feed('S', ['com.s']))
        }
      })

      expect(seen.size).toBe(12)
      expect(report.attempted).toBe(12)
    })
  })

  // Production found this the hard way: one feed violated a primary key and took the whole run down with it, after
  // 284 other sources had been fetched for nothing. A run is a batch job over data nobody controls, so an
  // unexpected error from one source is that source's failure and not the batch's.
  it('records an unexpected error against the source and finishes the run', async () => {
    await withTestDb(async (db) => {
      const test = await harness(db, [entry('bad'), entry('good')], [ok(feed('Good', ['com.good']))])

      const report = await indexAll({
        ...test.deps,
        fetchFeed: async (url: string) => {
          if (url.includes('bad')) {
            throw new Error('constraint violated')
          }
          return ok(feed('Good', ['com.good']))
        }
      })

      expect(report.failed).toBe(1)
      expect(report.ok).toBe(1)
      expect(report.attempted).toBe(2)
    })
  })
})

describe('indexAll and the whole catalogue (2026-09-07)', () => {
  const SHOT = [{ url: 'https://x.example/shot.png', width: 1170, height: 2532, device: 'iphone' }]

  it('recomputes every bundle id when asked, not only what the run touched, and says how many', async () => {
    await withTestDb(async (db) => {
      const first = await harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']))])
      await indexAll(first.deps)
      // A listing that gained screenshots under a schema the catalogue row predates: the row lacks what the listing
      // has, and a run in which the feed is unchanged never touches the bundle id.
      await db.update(appsTable).set({ screenshots: SHOT }).where(eq(appsTable.bundleId, 'com.a'))

      const unchanged = { status: 'unchanged' as const, httpStatus: 304, durationMs: 1 }
      const touched = await harness(db, [entry('alpha')], [unchanged])
      const before = await indexAll(touched.deps)
      expect(before.recomputed).toBe(0)
      expect((await db.select().from(catalogTable))[0]?.screenshots).toEqual([])

      const whole = await harness(db, [entry('alpha')], [unchanged])
      const report = await indexAll({ ...whole.deps, recompute: 'all' })

      expect(report.recomputed).toBe(1)
      expect((await db.select().from(catalogTable))[0]?.screenshots).toEqual(SHOT)
    })
  })
})

describe('indexAll and the App Store’s facts', () => {
  const unchanged: FetchOutcome = { status: 'unchanged', httpStatus: 304, durationMs: 1 }

  it('asks once about every app nobody has checked this week, and recomputes the ones whose genre changed', async () => {
    await withTestDb(async (db) => {
      await indexAll((await harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a', 'com.b', 'com.c']))])).deps)
      await saveAppStoreFacts(db, ['com.c'], new Map(), NOW)
      const asked: (readonly string[])[] = []
      const lookupAppStore: IndexDeps['lookupAppStore'] = async (bundleIds) => {
        asked.push(bundleIds)
        return {
          answers: new Map([
            ['com.a', { genre: 'Music', artist: 'Someone' }],
            ['com.b', null]
          ]),
          failures: []
        }
      }

      const second = await harness(db, [entry('alpha')], [unchanged])
      const report = await indexAll({ ...second.deps, lookupAppStore })
      await indexAll({ ...second.deps, lookupAppStore })

      expect(asked.map((bundleIds) => bundleIds.toSorted())).toEqual([['com.a', 'com.b']])
      expect(report.recomputed).toBe(1)
      expect(report.appStore).toEqual({ asked: 2, answered: 2, failures: {} })
    })
  })

  it('keeps the last answer and counts each reason when the App Store did not answer', async () => {
    await withTestDb(async (db) => {
      await indexAll((await harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']))])).deps)
      const lastMonth = new Date('2026-08-01T00:00:00Z')
      const music = { genre: 'Music', artist: 'Someone' }
      await saveAppStoreFacts(db, ['com.a'], new Map([['com.a', music]]), lastMonth)

      const second = await harness(db, [entry('alpha')], [unchanged])
      const refused = { reason: 'http-error' as const, message: '403 Forbidden' }
      const late = { reason: 'timeout' as const, message: 'no response within the deadline' }
      const report = await indexAll({
        ...second.deps,
        lookupAppStore: async () => ({ answers: new Map(), failures: [refused, late, refused] })
      })

      expect(report.appStore).toEqual({
        asked: 1,
        answered: 0,
        failures: { 'http-error: 403 Forbidden': 2, 'timeout: no response within the deadline': 1 }
      })
      expect(await db.select().from(appStoreFactsTable)).toEqual([
        { bundleId: 'com.a', ...music, checkedAt: lastMonth }
      ])
    })
  })

  it('finishes the run when the lookup throws, and reports the error as our own', async () => {
    await withTestDb(async (db) => {
      const test = await harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']))])

      const report = await indexAll({
        ...test.deps,
        lookupAppStore: async () => {
          throw new TypeError('batch is not iterable')
        }
      })

      expect(report.appStore).toEqual({
        asked: 1,
        answered: 0,
        failures: { 'own-error: TypeError: batch is not iterable': 1 }
      })
      expect(report.recomputed).toBe(1)
      expect(await db.select().from(catalogTable)).toHaveLength(1)
    })
  })
})

describe('indexAll and what it recomputes', () => {
  it('recomputes what the caller names, though no feed changed', async () => {
    await withTestDb(async (db) => {
      await indexAll((await harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a', 'com.b']))])).deps)

      const unchanged: FetchOutcome = { status: 'unchanged', httpStatus: 304, durationMs: 1 }
      const second = await harness(db, [entry('alpha')], [unchanged])
      expect((await indexAll({ ...second.deps, alsoRecompute: ['com.b'] })).recomputed).toBe(1)
    })
  })

  // An earlier release kept the spaces, so its snapshot has an app and an address for each spelling.
  it('makes one app of the spellings an older snapshot holds, and leaves none of their addresses', async () => {
    await withTestDb(async (db) => {
      const feeds = [ok(feed('Alpha', [' com.a', 'com.a']), 'hash-two')]
      const test = await harness(db, [entry('alpha')], feeds)
      const older = { sourceId: 'alpha.example', name: 'A' }
      await db.insert(appsTable).values([
        { ...older, bundleId: ' com.a' },
        { ...older, bundleId: 'com.a' }
      ])
      await db.insert(catalogTable).values([
        { bundleId: ' com.a', canonicalSourceId: 'alpha.example', name: 'A' },
        { bundleId: 'com.a', canonicalSourceId: 'alpha.example', name: 'A' }
      ])

      await indexAll(test.deps)

      expect((await db.select().from(appsTable)).map((row) => row.bundleId)).toEqual(['com.a'])
      expect((await db.select().from(catalogTable)).map((row) => row.bundleId)).toEqual(['com.a'])
    })
  })

  // A dropped app is in no feed any more, so "every bundle id any source carries" does not name it.
  it('still removes an app its feed dropped when it recomputes the whole catalogue', async () => {
    await withTestDb(async (db) => {
      await indexAll((await harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a', 'com.b']))])).deps)

      const second = await harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']), 'hash-two')])
      await indexAll({ ...second.deps, recompute: 'all' })

      expect((await db.select().from(catalogTable)).map((row) => row.bundleId)).toEqual(['com.a'])
    })
  })
})
