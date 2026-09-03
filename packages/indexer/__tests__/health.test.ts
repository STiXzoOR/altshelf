import { describe, expect, it } from 'vitest'
import { sourcesTable } from '@altshelf/db/schema/sources'
import { type TestDatabase, withTestDb } from '@altshelf/db/test'
import { failuresCovering, healthReport } from '../src/health.ts'

const NOW = new Date('2026-09-30T00:00:00Z')

interface Failing {
  slug: string
  failures: number
  error?: string
  lastFetchedAt?: Date
}

const given = async (db: TestDatabase, spec: Failing) =>
  db.insert(sourcesTable).values({
    id: `${spec.slug}.example`,
    slug: spec.slug,
    url: `https://${spec.slug}.example`,
    trust: 'unverified',
    status: spec.failures > 0 ? 'error' : 'ok',
    error: spec.failures > 0 ? (spec.error ?? 'dns: ENOTFOUND') : null,
    consecutiveFailures: spec.failures,
    lastFetchedAt: spec.lastFetchedAt ?? NOW
  })

describe('failuresCovering', () => {
  // Derived from the backoff rather than written as a constant, so changing the schedule cannot silently change
  // what "failing for seven days" means.
  it('works out how many consecutive failures span a week of backoff', () => {
    expect(failuresCovering(7)).toBe(5)
  })

  it('needs fewer failures to span a shorter window', () => {
    expect(failuresCovering(1)).toBeLessThan(failuresCovering(7))
  })
})

describe('healthReport', () => {
  it('lists a source that has been failing long enough', async () => {
    await withTestDb(async (db) => {
      await given(db, { slug: 'dead', failures: 6 })
      expect((await healthReport(db, NOW)).map((row) => row.slug)).toEqual(['dead'])
    })
  })

  it('leaves a source that has only just started failing', async () => {
    await withTestDb(async (db) => {
      await given(db, { slug: 'blip', failures: 1 })
      expect(await healthReport(db, NOW)).toEqual([])
    })
  })

  // Recovery removes the row from the issue, which is what stops the issue becoming a list nobody trusts.
  it('drops a source that has recovered, however bad it was', async () => {
    await withTestDb(async (db) => {
      await given(db, { slug: 'better', failures: 0 })
      expect(await healthReport(db, NOW)).toEqual([])
    })
  })

  it('carries the last error and when it was last tried', async () => {
    await withTestDb(async (db) => {
      await given(db, { slug: 'dead', failures: 6, error: 'http-error: 404 Not Found' })
      const row = (await healthReport(db, NOW))[0]
      expect(row?.error).toContain('404')
      expect(row?.lastFetchedAt).toEqual(NOW)
    })
  })

  it.each([
    ['dns: ENOTFOUND', 'block'],
    ['http-error: 404 Not Found', 'block'],
    ['http-error: 410 Gone', 'block'],
    ['http-error: 503 Service Unavailable', 'wait'],
    ['timeout: no response within the deadline', 'wait']
  ])('suggests what to do about %s', async (error, action) => {
    await withTestDb(async (db) => {
      await given(db, { slug: 'dead', failures: 6, error })
      expect((await healthReport(db, NOW))[0]?.action).toBe(action)
    })
  })

  it('suggests removal once a source has been gone for a month', async () => {
    await withTestDb(async (db) => {
      await given(db, { slug: 'ancient', failures: 40 })
      expect((await healthReport(db, NOW))[0]?.action).toBe('remove')
    })
  })
})
