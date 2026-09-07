import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { createSearchParamsCache } from 'nuqs/server'
import { hub } from '@/data/hub'
import type { SearchQuery } from '@/data/hub-types'
import { currentStore } from '@/data/store'
import { toApiListing } from '@/lib/api/views'
import { AppsFront } from '@/modules/hub/apps-front'
import { Browse } from '@/modules/hub/browse'
import { getQueryClient } from '@/modules/hub/query-client'
import { searchKey } from '@/modules/hub/search-key'
import { isFront, searchParsers } from '@/modules/hub/search-params'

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
  // The reader's store (ADR 0043), read here inside the boundary: the shelves, the chips and the list are all its.
  const store = await currentStore()

  // Nothing asked for: the Apps page is `apps.apple.com`'s Apps page (§20.8), and no search runs at all. The
  // shelves are rendered here and handed to the island, which shows them until the address says otherwise.
  if (isFront(state)) {
    // Awaited rather than rendered: the front is a server component, and the island it is handed to is a client
    // one, so it arrives as a tree already rendered here rather than as a component the client cannot render.
    const [categories, front] = await Promise.all([hub().categories(store), AppsFront()])
    return <Browse categories={categories.map((category) => category.id)} front={front} />
  }

  const query: SearchQuery = {
    q: state.q,
    ...(store === 'all' ? {} : { store }),
    ...(state.category === null ? {} : { category: state.category }),
    ...(state.source === null ? {} : { source: state.source }),
    ...(state.trust === null ? {} : { trust: state.trust }),
    ...(state.flags.length === 0 ? {} : { flags: state.flags }),
    sort: state.sort
  }

  const catalogue = hub()
  const [result, categories] = await Promise.all([catalogue.search(query), catalogue.categories(store)])

  const queryClient = getQueryClient()
  // The island reads an infinite query — the rest arrives page by page under a Show more — so the first page is
  // set in that shape: one page, fetched at offset 0.
  queryClient.setQueryData(searchKey(query), {
    pages: [
      {
        // The same mapper the endpoint publishes through, so the first page in the cache and the pages the island
        // fetches are one shape — including the line under the name, the sensitive flag and the screenshots.
        results: result.listings.map(toApiListing),
        total: result.total,
        nextOffset: result.nextOffset
      }
    ],
    pageParams: [0]
  })

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Browse categories={categories.map((category) => category.id)} />
    </HydrationBoundary>
  )
}
