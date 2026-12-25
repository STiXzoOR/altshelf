/**
 * The run behind the cron.
 *
 * Walk the registry, fetch each source under the §12 rules, parse with `@altshelf/core`, write through
 * `@altshelf/db`, invalidate the cache tags of whatever changed, and record health for whatever did not.
 *
 * It indexes exactly the sources it is handed and does not touch the registry. That separation is not tidiness: an
 * earlier version synced the registry from `entries` at the start of every run, so handing it a subset — the due
 * sources for one cron tick — would have deleted every row it was not given. `pnpm registry:sync` owns the
 * registry; this owns the fetching.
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
import { apps } from '@altshelf/db/repository/apps'
import { appsTable } from '@altshelf/db/schema/apps'
import { fetchLogTable } from '@altshelf/db/schema/fetch-log'
import { sourcesTable } from '@altshelf/db/schema/sources'
import { saveAppStoreFacts, staleAppStoreFacts } from '@altshelf/db/write/app-store-facts'
import { pruneFetchLog } from '@altshelf/db/write/prune-fetch-log'
import { recomputeCatalog } from '@altshelf/db/write/recompute-catalog'
import { upsertSource } from '@altshelf/db/write/upsert-source'
import type { AppStoreFailure, AppStoreLookup, AppStoreReport } from './app-store.ts'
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
  /**
   * Called once per changed source with `source:<slug>`; the cron route wires this to Next.js's tag invalidation.
   *
   * The slug rather than the id, because that is what a page tags itself with. A tag that does not match is
   * invisible: the source updates, the page keeps serving what it had, and nothing fails.
   */
  invalidate: (tag: string) => void | Promise<void>
  /** Caps a run so it fits the cron budget. Absent means the whole registry. */
  limit?: number
  /**
   * How many sources to fetch at once.
   *
   * A run is almost entirely waiting on other people's servers, and roughly a quarter of them are offline and cost
   * the full fifteen-second timeout, so one at a time cannot fit a five-minute cron budget. Kept modest: these are
   * a few hundred unrelated hosts, and the point is to stop waiting serially, not to arrive at any of them hard.
   */
  concurrency?: number
  version?: string
  /**
   * `touched`, the default: recompute the bundle ids the run's changed feeds carried. `all`: every bundle id any
   * source carries, which is how a catalogue row older than a column it copies is brought up to date (2026-09-07).
   */
  recompute?: 'touched' | 'all'
  /** Bundle ids to recompute whatever the feeds did: the ones whose reviewed override has changed. */
  alsoRecompute?: readonly string[]
  /** Asks the App Store about these bundle ids. Absent means nobody is asked. */
  lookupAppStore?: (bundleIds: readonly string[]) => Promise<AppStoreLookup>
}

export const DEFAULT_CONCURRENCY = 8

export interface IndexReport {
  attempted: number
  ok: number
  unchanged: number
  failed: number
  durationMs: number
  changed: string[]
  /** How many catalogue rows the run recomputed. */
  recomputed: number
  appStore: AppStoreReport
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

function countFailure(report: AppStoreReport, failure: AppStoreFailure): void {
  const key = `${failure.reason}: ${failure.message}`
  report.failures[key] = (report.failures[key] ?? 0) + 1
}

/**
 * Asks the App Store about every app it has not been asked about for a week, records the answers, and returns the
 * bundle ids whose genre changed.
 *
 * The feeds are what a run is for, so a lookup that throws costs the run nothing: every app keeps its last answer. The
 * report says why, and calls a throw our own error, because a request the App Store refused comes back as a failure.
 */
async function refreshAppStoreFacts(deps: IndexDeps, report: AppStoreReport): Promise<string[]> {
  if (deps.lookupAppStore === undefined) {
    return []
  }

  const now = deps.now()
  const stale = await staleAppStoreFacts(deps.db, await apps.bundleIds(deps.db), now)
  report.asked = stale.length
  if (stale.length === 0) {
    return []
  }

  let lookup: AppStoreLookup
  try {
    lookup = await deps.lookupAppStore(stale)
  } catch (error) {
    countFailure(report, { reason: 'own-error', message: String(error) })
    return []
  }

  report.answered = lookup.answers.size
  for (const failure of lookup.failures) {
    countFailure(report, failure)
  }
  return saveAppStoreFacts(deps.db, [...lookup.answers.keys()], lookup.answers, now)
}

export async function indexAll(deps: IndexDeps): Promise<IndexReport> {
  const started = deps.now().getTime()

  // A blocked source is not on the site, so asking its publisher for a feed on every tick would be the one thing
  // they explicitly asked us to stop doing.
  const due = deps.entries.filter((entry) => !entry.blocked).slice(0, deps.limit ?? deps.entries.length)

  const report: IndexReport = {
    attempted: due.length,
    ok: 0,
    unchanged: 0,
    failed: 0,
    durationMs: 0,
    changed: [],
    recomputed: 0,
    appStore: { asked: 0, answered: 0, failures: {} }
  }

  const touchedBundleIds = new Set<string>()

  const indexOne = async (entry: IndexEntry): Promise<void> => {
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
      return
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
      return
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
      return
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

  // A bounded pool rather than `Promise.all`: a few hundred simultaneous sockets would be both rude to the hosts
  // and a good way to exhaust the function's file descriptors. Each worker takes the next source until there are
  // none left, so a slow host delays only its own worker.
  const queue = [...due]
  const workers = Array.from({ length: Math.max(1, deps.concurrency ?? DEFAULT_CONCURRENCY) }, async () => {
    for (;;) {
      const entry = queue.shift()
      if (entry === undefined) {
        return
      }

      // A batch job over data nobody controls. An unexpected error — a feed that violates a constraint, a driver
      // that gives up — is that source's failure, not the run's; letting it escape would throw away every other
      // source already fetched.
      try {
        await indexOne(entry)
      } catch (error) {
        report.failed += 1
        const message = error instanceof Error ? error.message : String(error)
        try {
          const stored = await validatorsFor(deps.db, entry.id)
          await recordFailure(deps.db, entry, `unexpected: ${message}`, deps.now(), stored.consecutiveFailures + 1)
        } catch {
          // The database itself is unhappy. Nothing useful left to record; the run's totals still report it.
        }
      }
    }
  })
  await Promise.all(workers)

  for (const bundleId of [
    ...(await refreshAppStoreFacts(deps, report.appStore)),
    ...(deps.alsoRecompute ?? []),
    // Added to what the run touched rather than used instead of it: an app its feed has just dropped is carried by
    // nobody, and its catalogue row still has to go.
    ...(deps.recompute === 'all' ? await apps.bundleIds(deps.db) : [])
  ]) {
    touchedBundleIds.add(bundleId)
  }

  // One recompute for everything the run touched, rather than one per source: a bundle carried by six sources
  // would otherwise be recomputed six times and reach the same answer.
  report.recomputed = await recomputeCatalog(deps.db, [...touchedBundleIds])

  await pruneFetchLog(deps.db, deps.now())

  // Only what changed. Invalidating every tag on every run would defeat the cache the tags exist to protect.
  const slugOf = new Map(deps.entries.map((entry) => [entry.id, entry.slug]))
  for (const id of report.changed) {
    await deps.invalidate(`source:${slugOf.get(id) ?? id}`)
  }

  report.durationMs = deps.now().getTime() - started
  return report
}
