import { describe, expect, it } from 'vitest'
import { sources } from '../../src/repository/sources.ts'
import { sourcesTable } from '../../src/schema/sources.ts'
import { type TestDatabase, withTestDb } from '../../src/test.ts'

interface SeedOptions {
  id: string
  slug?: string
  blocked?: boolean
  nextFetchAt?: Date | null
  trust?: 'official' | 'developer' | 'community' | 'unverified'
}

const seed = async (db: TestDatabase, options: SeedOptions) =>
  db.insert(sourcesTable).values({
    id: options.id,
    slug: options.slug ?? options.id.replace(/[^a-z0-9]+/g, '-'),
    url: `https://${options.id}`,
    trust: options.trust ?? 'unverified',
    blocked: options.blocked ?? false,
    nextFetchAt: options.nextFetchAt ?? null
  })

describe('sources.bySlug', () => {
  it('returns the source', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'a.example', slug: 'alpha' })
      expect((await sources.bySlug(db, 'alpha'))?.id).toBe('a.example')
    })
  })

  // The blocked rule belongs here rather than in a page. Every caller needs it, and the one that forgets is a
  // disclosure bug: `blocked` is how a source that asked to be removed is removed.
  it('returns nothing for a blocked source, so a blocked entry cannot be reached by URL', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'b.example', slug: 'beta', blocked: true })
      expect(await sources.bySlug(db, 'beta')).toBeUndefined()
    })
  })

  it('returns nothing for a slug nobody has', async () => {
    await withTestDb(async (db) => {
      expect(await sources.bySlug(db, 'nothing-here')).toBeUndefined()
    })
  })
})

describe('sources.all', () => {
  it('omits blocked sources', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'a.example', slug: 'alpha' })
      await seed(db, { id: 'b.example', slug: 'beta', blocked: true })
      expect((await sources.all(db)).map((row) => row.slug)).toEqual(['alpha'])
    })
  })
})

describe('sources.due', () => {
  const at = (iso: string) => new Date(iso)

  it('returns the most overdue first, so a backlog drains oldest-first', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'late.example', slug: 'late', nextFetchAt: at('2026-09-01T00:00:00Z') })
      await seed(db, { id: 'later.example', slug: 'later', nextFetchAt: at('2026-09-02T00:00:00Z') })

      const due = await sources.due(db, at('2026-09-03T00:00:00Z'), 10)

      expect(due.map((row) => row.slug)).toEqual(['late', 'later'])
    })
  })

  it('includes a source that has never been fetched, whose next_fetch_at is null', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'new.example', slug: 'new', nextFetchAt: null })
      expect((await sources.due(db, at('2026-09-03T00:00:00Z'), 10)).map((row) => row.slug)).toEqual(['new'])
    })
  })

  it('leaves a source whose time has not come', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'soon.example', slug: 'soon', nextFetchAt: at('2026-09-04T00:00:00Z') })
      expect(await sources.due(db, at('2026-09-03T00:00:00Z'), 10)).toEqual([])
    })
  })

  // A blocked source is not on the site, so fetching it would be asking a publisher who requested removal for their
  // feed every six hours.
  it('never returns a blocked source, however overdue it looks', async () => {
    await withTestDb(async (db) => {
      await seed(db, { id: 'gone.example', slug: 'gone', blocked: true, nextFetchAt: at('2026-01-01T00:00:00Z') })
      expect(await sources.due(db, at('2026-09-03T00:00:00Z'), 10)).toEqual([])
    })
  })

  it('honours the limit, because a run has a cron budget', async () => {
    await withTestDb(async (db) => {
      for (const index of [1, 2, 3]) {
        await seed(db, { id: `s${index}.example`, slug: `s${index}`, nextFetchAt: at('2026-09-01T00:00:00Z') })
      }
      expect(await sources.due(db, at('2026-09-03T00:00:00Z'), 2)).toHaveLength(2)
    })
  })
})
