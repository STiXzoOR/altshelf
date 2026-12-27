/** How the last run found the sources. */
import { sources } from '@altshelf/db/repository/sources'
import { reasonOf } from '@/modules/hub/health-reasons'
import { handle } from '../../database.ts'
import type { HealthReport } from '../../hub-types.ts'
import { toSourceView } from '../../types.ts'

/**
 * When a run last read any feed successfully.
 *
 * Uncached, like search and for the same kind of reason: a health check served from a cache reports the past,
 * which is the one thing a health check must not do.
 */
export async function lastIndexedAtOf(): Promise<string | null> {
  return (await sources.lastIndexedAt(handle()))?.toISOString() ?? null
}

const DAY_MS = 86_400_000

/** The UTC day of an instant as a number. One that never was comes before them all. */
const dayOf = (at: Date | null): number => (at === null ? 0 : Math.floor(at.getTime() / DAY_MS))

/** The sources and how the last run found them. Those last read on one day stay in the slug's order. */
export async function healthOf(): Promise<HealthReport> {
  const rows = await sources.withLastReached(handle())
  const asked = rows.flatMap((row) => (row.source.lastFetchedAt === null ? [] : [row.source.lastFetchedAt.getTime()]))
  const failing = rows
    // One that no run has asked yet has not failed to answer.
    .filter((row) => row.source.status === 'error')
    .toSorted((left, right) => dayOf(right.lastReachedAt) - dayOf(left.lastReachedAt))

  return {
    checkedAt: asked.length === 0 ? null : new Date(Math.max(...asked)).toISOString(),
    total: rows.length,
    working: rows.filter((row) => row.source.status === 'ok').length,
    failing: failing.map((row) => ({
      source: toSourceView(row.source),
      since: row.lastReachedAt?.toISOString() ?? null,
      reason: reasonOf(row.source.error)
    }))
  }
}
