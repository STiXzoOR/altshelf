/**
 * The cron entry point.
 *
 * Linked from nowhere and useless without the bearer secret (spec §12). Everything it does lives in
 * `@altshelf/indexer`; this is the part that knows about the request, the environment and the cache.
 *
 * It takes its sources from the database rather than from the registry folder. Spec §5.4 has `loadRegistry` reading
 * the folder at build time, and a bundled serverless function has no folder to read — `pnpm registry:sync` is the
 * deploy step that puts the entries in the table, and merging a registry pull request triggers a deploy, so a
 * merged entry is still rows before the next run.
 */
import { revalidateTag } from 'next/cache'
import { createDb } from '@altshelf/db/client'
import { sources } from '@altshelf/db/repository/sources'
import { fetchFeed } from '@altshelf/indexer/fetcher'
import { indexAll } from '@altshelf/indexer/run'
import { env } from '@/env'
import { isAuthorised } from '@/lib/cron-auth'

/**
 * The cron budget. A run over a few hundred sources is mostly waiting on other people's servers.
 *
 * No `dynamic = 'force-dynamic'`: this app has Cache Components enabled, which rejects the segment config outright
 * because nothing is cached unless it asks to be with `use cache`. A route handler that writes never asks.
 */
export const maxDuration = 300

/**
 * How many sources one tick may attempt.
 *
 * Chosen from the measured steady-state rate rather than guessed: 285 sources took 74 seconds warm, so 150 leaves
 * roughly triple the headroom for a tick that happens to draw an unusual number of dead hosts.
 */
const SOURCES_PER_TICK = 150

export async function GET(request: Request): Promise<Response> {
  if (!isAuthorised(request, env.CRON_SECRET)) {
    // No detail. A 401 that explains itself tells a prober which half they got wrong.
    return new Response('Unauthorized', { status: 401 })
  }

  // The pooled driver: one run makes hundreds of writes, and the HTTP driver would open a connection per query.
  // There is no unconfigured case to answer with a 500: `env.ts` refuses to boot without a connection string, so
  // a deployment that reached this line has one.
  const db = createDb({ url: env.DATABASE_URL, mode: 'indexer' })
  // `?recompute=all`: every catalogue row rebuilt from its listings, for a row older than a column it copies. Run
  // by hand under the same secret; a tick never asks for it (2026-09-07).
  const recompute = new URL(request.url).searchParams.get('recompute') === 'all' ? 'all' : 'touched'

  // Only what is due, most overdue first, and only as many as a tick can finish. Measured against production: a
  // cold pass over all 285 takes 557 seconds and a steady-state pass 74, so a tick that asked for everything would
  // be killed mid-run on the first one. The backoff means whatever is left over is simply due on the next tick.
  const entries = (await sources.due(db, new Date(), SOURCES_PER_TICK)).map((row) => ({
    id: row.id,
    slug: row.slug,
    url: row.url,
    trust: row.trust,
    flags: row.flags,
    origins: row.origins,
    blocked: row.blocked,
    ...(row.groupName === null ? {} : { group: row.groupName })
  }))

  const report = await indexAll({
    db,
    entries,
    fetchFeed,
    now: () => new Date(),
    recompute,
    invalidate: (tag: string) => {
      // `updateTag` would be the immediate one, but Next restricts it to Server Actions and this is a route
      // handler. `{ expire: 0 }` is the equivalent here: the indexer has just replaced the data these pages were
      // built from, so there is no window in which serving the old copy is the right answer.
      revalidateTag(tag, { expire: 0 })
    }
  })

  // Every hub page is tagged `catalog` and nothing else — the home shelves, the categories, the directory and the
  // news are all reads across sources, and none of them can name which source changed. One invalidation for the
  // whole run rather than one per source, and none at all when nothing changed: a run that found nothing new must
  // not throw away a cache that is still correct.
  if (report.changed.length > 0 || recompute === 'all') {
    revalidateTag('catalog', { expire: 0 })
  }

  return Response.json(report)
}
