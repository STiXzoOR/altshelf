import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { createSearchParamsCache } from 'nuqs/server'
import { hub } from '@/data/hub'
import type { SearchQuery } from '@/data/hub-types'
import { Browse } from '@/modules/hub/browse'
import { getQueryClient } from '@/modules/hub/query-client'
import { searchKey } from '@/modules/hub/search-key'
import { searchParsers } from '@/modules/hub/search-params'

const params = createSearchParamsCache(searchParsers)

/** What the browse page is asked for, which is whatever the address carries. */
export interface BrowseResultsProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

/**
 * The results, which are the only part of this page that depends on the query string.
 *
 * Its own component inside `<Suspense>` because reading `searchParams` anywhere above it would stop the whole
 * route prerendering: with Cache Components on, a page that reads the query string at the top is a page that
 * cannot be a static shell (§7.2). The chrome and the heading are prerendered; this streams in.
 */
export async function BrowseResults(props: BrowseResultsProps) {
  const state = params.parse(await props.searchParams)
  const query: SearchQuery = {
    q: state.q,
    ...(state.store === 'all' ? {} : { store: state.store }),
    ...(state.category === null ? {} : { category: state.category }),
    ...(state.source === null ? {} : { source: state.source }),
    ...(state.trust === null ? {} : { trust: state.trust }),
    ...(state.flags.length === 0 ? {} : { flags: state.flags }),
    sort: state.sort
  }

  const catalogue = hub()
  const [result, categories] = await Promise.all([catalogue.search(query), catalogue.categories()])

  const queryClient = getQueryClient()
  queryClient.setQueryData(searchKey(query), {
    results: result.listings.map((listing) => ({
      bundleId: listing.app.bundleId,
      name: listing.app.name,
      ...(listing.app.iconUrl === undefined ? {} : { iconUrl: listing.app.iconUrl }),
      ...(listing.app.category === undefined ? {} : { category: listing.app.category }),
      kinds: [...listing.kinds]
    })),
    total: result.total,
    nextOffset: result.nextOffset
  })

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Browse categories={categories.map((category) => category.id)} />
    </HydrationBoundary>
  )
}
