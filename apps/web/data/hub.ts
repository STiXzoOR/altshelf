/**
 * The seam the hub's own pages read the catalogue through.
 *
 * Beside `data/repository.ts` rather than inside it. That one answers questions about one source and is
 * implementable without a database at all (ADR 0038); these have no answer in a single-source deployment — what is
 * on the home shelves, which sources carry this bundle id, what matched this search — so keeping them apart is what
 * stops the interface single-source mode has to satisfy growing by seven methods it cannot implement.
 *
 * `one-repository.test.ts` guards the whole `data/` tree, so this is covered by it already.
 */
import { canonicalAppOf, versionsOf } from './db/hub/apps.ts'
import { appChangesOf, sourceChangesOf, sourceIdsOf, sourceNewsChangesOf, storyChangesOf } from './db/hub/changes.ts'
import { directoryOf, directoryTotalOf, topSourcesOf } from './db/hub/directory.ts'
import { healthOf, lastIndexedAtOf } from './db/hub/health.ts'
import { searchOf } from './db/hub/search.ts'
import { categoriesOf, categoryFrontOf, emulatorsOf, shelvesOf, statsOf } from './db/hub/shelves.ts'
import { newsOf, storyOf } from './db/hub/stories.ts'
import { todayOf } from './db/hub/today.ts'
import { instantOf } from './db/instant.ts'
import type { HubRepository } from './hub-types.ts'

/**
 * The catalogue this deployment reads across every source.
 *
 * A missing database is not a case it has to answer. `env.ts` refuses to let the process start without one,
 * which is earlier than the first page and earlier than the first cache miss.
 */
export function hub(): HubRepository {
  return {
    today: todayOf,
    shelves: shelvesOf,
    categoryFront: categoryFrontOf,
    categories: categoriesOf,
    emulators: emulatorsOf,
    directory: directoryOf,
    directoryTotal: directoryTotalOf,
    canonicalApp: canonicalAppOf,
    versions: versionsOf,
    news: newsOf,
    story: storyOf,
    search: searchOf,
    lastIndexedAt: lastIndexedAtOf,
    instant: instantOf,
    appChanges: appChangesOf,
    sourceChanges: sourceChangesOf,
    sourceNewsChanges: sourceNewsChangesOf,
    storyChanges: storyChangesOf,
    sourceIds: sourceIdsOf,
    topSources: topSourcesOf,
    stats: statsOf,
    health: healthOf
  }
}
