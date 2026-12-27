/** The search over apps and sources. */
import { kindsFor } from '@altshelf/constants/stores'
import { catalog, type SearchFilters } from '@altshelf/db/repository/catalog'
import { sources } from '@altshelf/db/repository/sources'
import { TRUST_RANK } from '@altshelf/db/schema/enums'
import { handle } from '../../database.ts'
import type { SearchQuery, SearchResult } from '../../hub-types.ts'
import { toSourceView } from '../../types.ts'
import { instantOf } from '../instant.ts'
import { toCatalogListing } from './listings.ts'

/** How many results one page of a search returns when the caller does not say. */
// Twenty-four rather than fifty: a page of the Apps tab is a page of raw feed icons from hosts the optimiser
// cannot reach, and fifty of them weighed five megabytes on the preview (§7.10).
const SEARCH_PAGE_SIZE = 24

/** How many sources a search answers with. More than this is one or two letters, which name nothing yet. */
const SEARCH_SOURCES = 100

const isForWordsAlone = (query: SearchQuery): boolean =>
  query.q.trim() !== '' &&
  query.category === undefined &&
  query.except === undefined &&
  query.source === undefined &&
  query.trust === undefined &&
  (query.flags === undefined || query.flags.length === 0)

/**
 * A search.
 *
 * The route handler in front of it sets the edge cache header; the read itself is the snapshot's FTS5 index, which
 * answers in a tenth of a millisecond (ADR 0044).
 */
export async function searchOf(query: SearchQuery): Promise<SearchResult> {
  const db = handle()
  const limit = query.limit ?? SEARCH_PAGE_SIZE
  const offset = query.offset ?? 0

  const source = query.source === undefined ? undefined : await sources.bySlug(db, query.source)
  if (query.source !== undefined && source === undefined) {
    // A slug nobody publishes under matches nothing, which is honest; falling through would ignore the filter.
    return { listings: [], total: 0, nextOffset: null }
  }

  const filters: SearchFilters = {
    ...(query.category === undefined ? {} : { category: query.category }),
    ...(query.except === undefined ? {} : { except: query.except }),
    ...(query.trust === undefined ? {} : { maxTrustRank: TRUST_RANK[query.trust] ?? 3 }),
    ...(query.store === undefined ? {} : { kinds: kindsFor(query.store) }),
    ...(source === undefined ? {} : { sourceId: source.id }),
    ...(query.flags === undefined || query.flags.length === 0 ? {} : { flags: query.flags }),
    ...(query.sort === undefined ? {} : { sort: query.sort }),
    now: await instantOf(),
    limit,
    offset
  }

  const [page, found] = await Promise.all([
    catalog.searchPage(db, query.q, filters),
    // The filters are about apps, and a later page has the sources of the first.
    isForWordsAlone(query) && offset === 0
      ? sources.search(db, query.q, {
          limit: query.limit ?? SEARCH_SOURCES,
          ...(query.store === undefined ? {} : { kinds: kindsFor(query.store) })
        })
      : undefined
  ])

  return {
    listings: page.rows.map(toCatalogListing),
    total: page.total,
    nextOffset: offset + page.rows.length < page.total ? offset + page.rows.length : null,
    ...(page.isLoose === true ? { isLoose: true } : {}),
    ...(found === undefined ? {} : { sources: found.rows.map(toSourceView), sourcesTotal: found.total })
  }
}
