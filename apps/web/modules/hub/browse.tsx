'use client'

import type * as React from 'react'
import { useTranslations } from 'next-intl'
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { useQueryStates } from 'nuqs'
import type { Screenshot } from '@altshelf/constants/catalog'
import { CategoryChip } from '@/components/storefront/category-chip'
import type { SearchQuery } from '@/data/hub-types'
import { useStore } from '@/hooks/use-store'
import type { SearchResponse } from '@/lib/api/search-schema'
import { categoryIcon, categoryKey } from '@/modules/hub/categories'
import { searchKey, searchPath } from '@/modules/hub/search-key'
import { isFront, searchParsers } from '@/modules/hub/search-params'
import { SearchResults } from '@/modules/hub/search-results'
import { labelWordsOf } from '@/modules/shell/labels'
import type { StoreFilter } from '@/modules/shell/preferences'

/**
 * The one genuinely interactive surface on the site.
 *
 * The URL is the state (§7.4), so a link a reader copies carries their filters and the back button restores them.
 * The search field lives in the page title (`browse-search.tsx`) and speaks to this island through the address
 * alone; the previous page stays visible while the next is in flight, and the results come from `/api/v1/search` —
 * the same endpoint anyone else can call.
 *
 * The first page is already in the query cache: the server rendered it and dehydrated it, so this fetches nothing
 * until the reader changes something.
 */
interface BrowseProps {
  /** Every category with something in it, for the chips. */
  categories: readonly string[]
  /**
   * The App Store's Apps page — the hero carousel and the shelves — rendered on the server for an address that
   * asks for nothing, and shown in place of the results until the reader asks for something (§20.8).
   */
  front?: React.ReactNode
  /**
   * The store in the path the page was rendered at (ADR 0048). The island keys its query on the store, and on the
   * server it cannot read a cookie: without this it would key on "every store" and miss what the page prepared.
   */
  store: StoreFilter
}

/** The endpoint's optional fields may be `undefined`; the view's may only be absent (`exactOptionalPropertyTypes`). */
function toScreenshot(shot: SearchResponse['results'][number]['screenshots'][number]): Screenshot {
  return {
    url: shot.url,
    ...(shot.width === undefined ? {} : { width: shot.width }),
    ...(shot.height === undefined ? {} : { height: shot.height }),
    ...(shot.device === undefined ? {} : { device: shot.device })
  }
}

export function Browse(props: BrowseProps) {
  // `push` rather than nuqs's default `replace`: §7.4 wants the back button to restore the previous query, and a
  // replaced entry leaves it going back to whatever page the reader arrived from.
  const [state] = useQueryStates(searchParsers, { history: 'push' })
  // The reader's store, from the cookie that chose this page (ADR 0048): the same key the server dehydrated the
  // first page under, so the first view fetches nothing. The server's own answer is passed in, because there is no
  // cookie to read while it renders.
  const [store] = useStore(props.store)
  const t = useTranslations('hub')
  const words = useTranslations('app')
  const labels = useTranslations('labels')
  const notices = useTranslations('notices')

  const query: SearchQuery = {
    q: state.q,
    ...(store === 'all' ? {} : { store }),
    ...(state.category === null ? {} : { category: state.category }),
    ...(state.source === null ? {} : { source: state.source }),
    ...(state.trust === null ? {} : { trust: state.trust }),
    ...(state.flags.length === 0 ? {} : { flags: state.flags }),
    sort: state.sort
  }

  // An address that asks for nothing shows the shelves the server rendered, and fetches nothing. A reader who
  // reaches that address by clearing the box was sent to the server for the shelves (`sidebar.tsx`), so with none
  // in hand this shows nothing rather than the whole catalogue for the moment the page takes to arrive.
  const front = isFront(state)
  const showFront = props.front !== undefined && front
  const results = useInfiniteQuery({
    queryKey: searchKey(query),
    enabled: !front,
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const response = await fetch(searchPath(pageParam > 0 ? { ...query, offset: pageParam } : query))
      if (!response.ok) {
        throw new Error(`search failed with ${response.status}`)
      }
      // Typed rather than parsed. The handler validates its own payload against `searchResponseSchema` before it
      // serialises, so a second check here would prove nothing the server has not already proved — and it would
      // put the whole of zod, ninety-seven kilobytes of it, into every visitor's browser.
      const body: SearchResponse = await response.json()
      return body
    },
    // The rest, page by page under a Show more: the endpoint says where the next page starts, or that there is none.
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    // Without this every keystroke empties the list and the page jumps. §7.4.
    placeholderData: keepPreviousData
  })

  const pages = results.data?.pages ?? []
  const listings = pages
    .flatMap((page) => page.results)
    .map((result) => ({
      app: {
        bundleId: result.bundleId,
        name: result.name,
        ...(result.subtitle === undefined ? {} : { subtitle: result.subtitle }),
        ...(result.developer === undefined ? {} : { developer: result.developer }),
        ...(result.beta === undefined ? {} : { beta: result.beta }),
        ...(result.tint === undefined ? {} : { tint: result.tint }),
        ...(result.iconUrl === undefined ? {} : { iconUrl: result.iconUrl }),
        ...(result.category === undefined ? {} : { category: result.category }),
        labels: result.labels,
        ...(result.sensitive === true ? { sensitive: true } : {}),
        screenshots: result.screenshots.map(toScreenshot)
      },
      kinds: result.kinds
    }))

  return (
    <div data-slot='browse' className='flex flex-col gap-4'>
      {/* The App Store's chips across the top of its Apps page (§20.6): links to the category pages, 4 apart, in
          one row that scrolls under the gutter below lg; none over a search, as it shows none over its results.
          The row is bled like every strip — 15 above and below for the chips' small shadow, the gutter below lg
          and 15 from it — because a scroller clips at its own box (2026-09-07). */}
      {showFront ? (
        <div
          role='group'
          aria-label={t('browseCategories')}
          data-slot='category-chips'
          className='no-scrollbar -mx-6.25 -my-3.75 flex gap-1 overflow-x-auto px-6.25 py-3.75 lg:-mx-3.75 lg:px-3.75'
        >
          {props.categories.map((category) => (
            <CategoryChip
              key={category}
              label={words(categoryKey(category))}
              icon={categoryIcon(category)}
              href={`/categories/${encodeURIComponent(category)}`}
            />
          ))}
        </div>
      ) : null}

      {showFront ? (
        props.front
      ) : front ? null : (
        <SearchResults
          results={listings}
          countLabel={t('resultCount', { count: pages[0]?.total ?? 0 })}
          getLabel={t('view')}
          emptyTitle={t('searchEmptyTitle')}
          emptyBody={t('searchEmptyBody')}
          labelWords={labelWordsOf(labels)}
          revealLabel={notices('reveal')}
          pending={results.isPlaceholderData}
          {...(results.hasNextPage
            ? {
                more: {
                  label: t('showMore'),
                  pending: results.isFetchingNextPage,
                  onMore: () => void results.fetchNextPage()
                }
              }
            : {})}
        />
      )}
    </div>
  )
}
