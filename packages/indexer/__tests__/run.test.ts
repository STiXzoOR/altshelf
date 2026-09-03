import { eq, sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { sourcesTable } from '@altshelf/db/schema/sources'
import { type TestDatabase, withTestDb } from '@altshelf/db/test'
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

const harness = (db: TestDatabase, entries: ReturnType<typeof entry>[], outcomes: FetchOutcome[]): Harness => {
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
        const outcome = outcomes[call] ?? outcomes[outcomes.length - 1]
        call += 1
        return outcome as FetchOutcome
      }
    }
  }
}

describe('indexAll', () => {
  it('writes a source the registry has but the database has never seen', async () => {
    await withTestDb(async (db) => {
      const test = harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']))])

      const report = await indexAll(test.deps)

      expect(report.attempted).toBe(1)
      expect(report.ok).toBe(1)
      const rows = await db.select().from(sourcesTable)
      expect(rows[0]?.name).toBe('Alpha')
      expect(rows[0]?.appCount).toBe(1)
    })
  })

  it('sends the stored validator on the next run and treats 304 as a success that changed nothing', async () => {
    await withTestDb(async (db) => {
      const first = harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']))])
      await indexAll(first.deps)

      const second = harness(db, [entry('alpha')], [{ status: 'unchanged', httpStatus: 304, durationMs: 1 }])
      const report = await indexAll(second.deps)

      expect(second.requested[0]?.etag, 'the etag from the first run is sent back').toBe('W/"one"')
      expect(report.unchanged).toBe(1)
      expect(report.ok).toBe(0)
    })
  })

  it('invalidates only the tags of the sources that changed', async () => {
    await withTestDb(async (db) => {
      const first = harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']))])
      await indexAll(first.deps)
      expect(first.invalidated).toEqual(['source:alpha.example'])

      const second = harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']), 'hash-one')])
      await indexAll(second.deps)
      expect(second.invalidated, 'the body did not change, so no page needs rebuilding').toEqual([])
    })
  })

  // A quarter of feeds are offline at any moment. A run that stopped at the first failure would never finish.
  it('records a failure and keeps going', async () => {
    await withTestDb(async (db) => {
      const test = harness(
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
      await indexAll(harness(db, [entry('dead')], [failure]).deps)
      const afterOne = (await db.select().from(sourcesTable))[0]?.nextFetchAt
      await indexAll(harness(db, [entry('dead')], [failure]).deps)
      const afterTwo = (await db.select().from(sourcesTable))[0]?.nextFetchAt

      expect((afterTwo?.getTime() ?? 0) > (afterOne?.getTime() ?? 0)).toBe(true)
    })
  })

  it('clears the failure count when a source recovers', async () => {
    await withTestDb(async (db) => {
      await indexAll(
        harness(db, [entry('flaky')], [{ status: 'error', reason: 'dns', message: 'x', durationMs: 1 }]).deps
      )
      await indexAll(harness(db, [entry('flaky')], [ok(feed('Flaky', ['com.c']))]).deps)

      const rows = await db.select().from(sourcesTable)
      expect(rows[0]?.consecutiveFailures).toBe(0)
      expect(rows[0]?.status).toBe('ok')
      expect(rows[0]?.error).toBeNull()
    })
  })

  it('never fetches a blocked source', async () => {
    await withTestDb(async (db) => {
      const test = harness(db, [{ ...entry('gone'), blocked: true }], [ok(feed('Gone', []))])

      const report = await indexAll(test.deps)

      expect(test.requested).toEqual([])
      expect(report.attempted).toBe(0)
    })
  })

  it('records a row in the fetch log whether or not anything changed', async () => {
    await withTestDb(async (db) => {
      await indexAll(harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']))]).deps)
      const log = await db.execute<{ count: number }>(sql`select count(*)::int as count from fetch_log`)
      expect(Number(log.rows[0]?.count)).toBe(1)
    })
  })

  it('reports how long the whole run took', async () => {
    await withTestDb(async (db) => {
      const report = await indexAll(harness(db, [entry('alpha')], [ok(feed('Alpha', ['com.a']))]).deps)
      expect(report.durationMs).toBeGreaterThanOrEqual(0)
    })
  })
})
