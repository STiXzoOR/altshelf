/**
 * The rows spec §11.3's daily issue lists.
 *
 * A source is worth a maintainer's attention once it has been failing for about a week, which is expressed in
 * consecutive failures rather than in days because that is what the database stores. The threshold is derived from
 * the backoff instead of written as a number, so changing the schedule cannot silently change what "failing for a
 * week" means.
 *
 * The suggested action is a hint, never an instruction: removing a source is a reviewer's decision and the
 * registry's `blocked` flag is how it is recorded.
 */
import { and, desc, eq, gte } from 'drizzle-orm'
import type { Db } from '@altshelf/db/database'
import { sourcesTable } from '@altshelf/db/schema/sources'
import { intervalMinutes } from './schedule.ts'

export type SuggestedAction = 'wait' | 'block' | 'remove'

export interface HealthRow {
  id: string
  slug: string
  url: string
  error: string | null
  consecutiveFailures: number
  lastFetchedAt: Date | null
  lastChangedAt: Date | null
  action: SuggestedAction
}

/** The fewest consecutive failures whose backoff intervals add up to at least `days`. */
export function failuresCovering(days: number): number {
  const target = days * 24 * 60
  let elapsed = 0
  let failures = 0
  while (elapsed < target) {
    elapsed += intervalMinutes(failures)
    failures += 1
  }
  return failures
}

const GONE_FOR_A_WEEK = failuresCovering(7)
const GONE_FOR_A_MONTH = failuresCovering(30)

/**
 * A hint about what to do next.
 *
 * A name that no longer resolves, or a host answering 404 or 410, is not coming back on its own — those are worth
 * blocking. A 5xx or a timeout is a bad week for someone's server, which is worth waiting out.
 */
function suggest(error: string | null, failures: number): SuggestedAction {
  if (failures >= GONE_FOR_A_MONTH) {
    return 'remove'
  }
  const text = error ?? ''
  if (text.startsWith('dns:') || /\b(404|410)\b/.test(text)) {
    return 'block'
  }
  return 'wait'
}

export async function healthReport(db: Db, _now: Date): Promise<HealthRow[]> {
  const rows = await db
    .select()
    .from(sourcesTable)
    .where(and(eq(sourcesTable.status, 'error'), gte(sourcesTable.consecutiveFailures, GONE_FOR_A_WEEK)))
    .orderBy(desc(sourcesTable.consecutiveFailures))

  return rows.map((row) => ({
    id: row.id,
    slug: row.slug,
    url: row.url,
    error: row.error,
    consecutiveFailures: row.consecutiveFailures,
    lastFetchedAt: row.lastFetchedAt,
    lastChangedAt: row.lastChangedAt,
    action: suggest(row.error, row.consecutiveFailures)
  }))
}
