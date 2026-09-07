import { describe, expect, it, vi } from 'vitest'

const revalidated: string[] = []
const changed: string[] = []
let recomputeAsked: string | undefined

vi.mock('next/cache', () => ({
  revalidateTag: (tag: string) => {
    revalidated.push(tag)
  }
}))

// The route reads its secrets from `env`, which validates at import. Handing it the two values it uses is the
// whole substitution; stubbing `process.env` would no longer reach it.
vi.mock('@/env', () => ({
  env: { CRON_SECRET: 'secret', DATABASE_URL: 'postgres://reader:secret@db.example.invalid/altshelf' }
}))

vi.mock('@altshelf/db/client', () => ({ createDb: () => ({}) }))
vi.mock('@altshelf/db/repository/sources', () => ({ sources: { due: async () => [] } }))
vi.mock('@altshelf/indexer/fetcher', () => ({ fetchFeed: async () => ({ status: 'error' }) }))

/** The half of `IndexDeps` this test drives. */
interface Invalidating {
  invalidate: (tag: string) => void
  recompute?: string
}

vi.mock('@altshelf/indexer/run', () => ({
  indexAll: async (deps: Invalidating) => {
    recomputeAsked = deps.recompute
    for (const tag of changed) {
      deps.invalidate(tag)
    }
    return { attempted: changed.length, ok: 0, unchanged: 0, failed: 0, durationMs: 1, changed, recomputed: 0 }
  }
}))

const route = await import('@/app/api/cron/index/route')

/** The tags one run declares, in the order the route passed them on. */
const runCron = async (tags: readonly string[]): Promise<string[]> => {
  revalidated.length = 0
  changed.length = 0
  changed.push(...tags)
  await route.GET(new Request('https://altshelf.app/api/cron/index', { headers: { authorization: 'Bearer secret' } }))
  return [...revalidated]
}

describe('a recompute of the whole catalogue (2026-09-07)', () => {
  it('passes the ask on to the run and invalidates the catalogue even when no feed changed', async () => {
    revalidated.length = 0
    changed.length = 0
    recomputeAsked = undefined
    await route.GET(
      new Request('https://altshelf.app/api/cron/index?recompute=all', { headers: { authorization: 'Bearer secret' } })
    )

    expect(recomputeAsked).toBe('all')
    expect(revalidated).toContain('catalog')
  })

  it('recomputes only what a run touched by default', async () => {
    recomputeAsked = undefined
    await runCron([])

    expect(recomputeAsked).toBe('touched')
  })
})

describe('the index run invalidates what the pages read', () => {
  it('invalidates the catalogue tag once when any source changed', async () => {
    // Every hub page is tagged `catalog` and nothing else. Without this the home shelves, the directory and the
    // news keep serving what they had until their cache life runs out, which is hours after the run.
    const tags = await runCron(['source:a', 'source:b'])

    expect(tags).toContain('catalog')
    expect(tags.filter((tag) => tag === 'catalog')).toHaveLength(1)
  })

  it('passes on every source tag the run declared', async () => {
    expect(await runCron(['source:a', 'source:b'])).toEqual(expect.arrayContaining(['source:a', 'source:b']))
  })

  it('invalidates nothing when no source changed', async () => {
    // A run that found nothing new must not throw away a cache that is still correct.
    expect(await runCron([])).toEqual([])
  })
})
