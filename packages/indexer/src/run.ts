/**
 * The run behind the cron.
 *
 * Walk the registry, fetch each source under the §12 rules, parse with `@altshelf/core`, write through
 * `@altshelf/db`, invalidate the cache tags of whatever changed, and record health for whatever did not.
 *
 * Every dependency is an argument. The database, the registry, the fetcher, the clock and the tag invalidator are
 * all passed in, which is what lets a test drive a whole run against an in-memory Postgres with no socket open.
 *
 * The shape is deliberately failure-tolerant. Spec §2 measured roughly a quarter of feeds offline at any moment, so
 * a run that aborted on the first error would never reach the end of the registry; every source is attempted, its
 * outcome recorded, and the run reports the totals.
 */
import { eq } from 'drizzle-orm'
import { FeedError } from '@altshelf/core/feed-error'
import { parseFeed } from '@altshelf/core/parse'
import type { Db } from '@altshelf/db/database'
import { appsTable } from '@altshelf/db/schema/apps'
import { fetchLogTable } from '@altshelf/db/schema/fetch-log'
import { sourcesTable } from '@altshelf/db/schema/sources'
import { recomputeCatalog } from '@altshelf/db/write/recompute-catalog'
import { syncRegistry } from '@altshelf/db/write/sync-registry'
import { upsertSource } from '@altshelf/db/write/upsert-source'
import type { FetchFeedOptions, FetchOutcome } from './fetcher.ts'
import { nextFetchAt } from './schedule.ts'

export interface IndexEntry {
  id: string
  slug: string
  url: string
  trust: 'official' | 'developer' | 'community' | 'unverified'
  flags: ('nsfw' | 'tweaked' | 'jailbreak')[]
  origins: string[]
  blocked: boolean
  group?: string
}

export interface IndexDeps {
  db: Db
  entries: readonly IndexEntry[]
  fetchFeed: (url: string, options?: FetchFeedOptions) => Promise<FetchOutcome>
  now: () => Date
  /** Called once per changed source with `source:<id>`; the cron route wires this to Next.js's tag invalidation. */
  invalidate: (tag: string) => void | Promise<void>
  /** Caps a run so it fits the cron budget. Absent means the whole registry. */
  limit?: number
  version?: string
}

export interface IndexReport {
  attempted: number
  ok: number
  unchanged: number
  failed: number
  durationMs: number
  changed: string[]
}

interface StoredValidators {
  etag: string | null
  lastModified: string | null
  consecutiveFailures: number
}

async function validatorsFor(db: Db, id: string): Promise<StoredValidators> {
  const rows = await db
    .select({
      etag: sourcesTable.etag,
      lastModified: sourcesTable.lastModified,
      consecutiveFailures: sourcesTable.consecutiveFailures
    })
    .from(sourcesTable)
    .where(eq(sourcesTable.id, id))
    .limit(1)

  return rows[0] ?? { etag: null, lastModified: null, consecutiveFailures: 0 }
}

async function recordFailure(db: Db, entry: IndexEntry, message: string, now: Date, failures: number): Promise<void> {
  await db
    .update(sourcesTable)
    .set({
      status: 'error',
      error: message,
      consecutiveFailures: failures,
      lastFetchedAt: now,
      nextFetchAt: nextFetchAt(now, failures)
    })
    .where(eq(sourcesTable.id, entry.id))
}

export async function indexAll(deps: IndexDeps): Promise<IndexReport> {
  const started = deps.now().getTime()

  // Before anything is fetched, so a pull request merged this morning becomes rows on this run rather than the next.
  await syncRegistry(deps.db, deps.entries)

  // A blocked source is not on the site, so asking its publisher for a feed every six hours would be the one thing
  // they explicitly asked us to stop doing.
  const due = deps.entries.filter((entry) => !entry.blocked).slice(0, deps.limit ?? deps.entries.length)

  const report: IndexReport = {
    attempted: due.length,
    ok: 0,
    unchanged: 0,
    failed: 0,
    durationMs: 0,
    changed: []
  }

  const touchedBundleIds = new Set<string>()

  for (const entry of due) {
    const now = deps.now()
    const stored = await validatorsFor(deps.db, entry.id)

    const outcome = await deps.fetchFeed(entry.url, {
      etag: stored.etag,
      lastModified: stored.lastModified,
      ...(deps.version === undefined ? {} : { version: deps.version })
    })

    if (outcome.status === 'error') {
      report.failed += 1
      await recordFailure(deps.db, entry, `${outcome.reason}: ${outcome.message}`, now, stored.consecutiveFailures + 1)
      await deps.db.insert(fetchLogTable).values({
        sourceId: entry.id,
        at: now,
        status: outcome.reason,
        httpStatus: outcome.httpStatus ?? null,
        durationMs: outcome.durationMs,
        changed: false
      })
      continue
    }

    if (outcome.status === 'unchanged') {
      report.unchanged += 1
      await deps.db
        .update(sourcesTable)
        .set({
          status: 'ok',
          error: null,
          consecutiveFailures: 0,
          lastFetchedAt: now,
          nextFetchAt: nextFetchAt(now, 0)
        })
        .where(eq(sourcesTable.id, entry.id))
      await deps.db.insert(fetchLogTable).values({
        sourceId: entry.id,
        at: now,
        status: 'unchanged',
        httpStatus: outcome.httpStatus,
        durationMs: outcome.durationMs,
        changed: false
      })
      continue
    }

    // It fetched. Whether it is a feed is a separate question, and the answer is often no: about 35 of the seeded
    // URLs answer a dead host with an HTML page and a 200.
    let parsed
    try {
      parsed = parseFeed(outcome.bytes, { url: entry.url })
    } catch (error) {
      const message = error instanceof FeedError ? `${error.reason}: ${error.message}` : String(error)
      report.failed += 1
      await recordFailure(deps.db, entry, message, now, stored.consecutiveFailures + 1)
      await deps.db.insert(fetchLogTable).values({
        sourceId: entry.id,
        at: now,
        status: 'unparseable',
        httpStatus: outcome.httpStatus,
        bytes: outcome.bytes.length,
        durationMs: outcome.durationMs,
        changed: false
      })
      continue
    }

    // The bundle ids of what the source carried *before* this write, so an app it has just dropped still gets its
    // catalogue row recomputed and removed.
    const before = await deps.db
      .select({ bundleId: appsTable.bundleId })
      .from(appsTable)
      .where(eq(appsTable.sourceId, entry.id))

    const result = await upsertSource(
      deps.db,
      {
        ...entry,
        contentHash: outcome.contentHash,
        etag: outcome.etag,
        lastModified: outcome.lastModified,
        bytes: outcome.bytes.length,
        durationMs: outcome.durationMs,
        fetchedAt: now
      },
      parsed
    )

    await deps.db
      .update(sourcesTable)
      .set({ nextFetchAt: nextFetchAt(now, 0) })
      .where(eq(sourcesTable.id, entry.id))

    await deps.db.insert(fetchLogTable).values({
      sourceId: entry.id,
      at: now,
      status: 'ok',
      httpStatus: outcome.httpStatus,
      bytes: outcome.bytes.length,
      durationMs: outcome.durationMs,
      warnings: parsed.warnings,
      changed: result.changed
    })

    if (result.changed) {
      report.ok += 1
      report.changed.push(entry.id)
      for (const row of before) {
        touchedBundleIds.add(row.bundleId)
      }
      for (const app of parsed.apps) {
        touchedBundleIds.add(app.bundleIdentifier)
      }
    } else {
      report.unchanged += 1
    }
  }

  // One recompute for everything the run touched, rather than one per source: a bundle carried by six sources
  // would otherwise be recomputed six times and reach the same answer.
  await recomputeCatalog(deps.db, [...touchedBundleIds])

  // Only what changed. Invalidating every tag on every run would defeat the cache the tags exist to protect.
  for (const id of report.changed) {
    await deps.invalidate(`source:${id}`)
  }

  report.durationMs = deps.now().getTime() - started
  return report
}
