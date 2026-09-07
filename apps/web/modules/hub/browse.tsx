'use client'

import type * as React from 'react'
import { useTranslations } from 'next-intl'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useQueryStates } from 'nuqs'
import { CategoryChip } from '@/components/storefront/category-chip'
import type { SearchQuery } from '@/data/hub-types'
import { useStore } from '@/hooks/use-store'
import type { SearchResponse } from '@/lib/api/search-schema'
import { categoryIcon, categoryKey } from '@/modules/hub/categories'
import { searchKey, searchPath } from '@/modules/hub/search-key'
import { isFront, searchParsers } from '@/modules/hub/search-params'
import { SearchResults } from '@/modules/hub/search-results'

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
}

export function Browse(props: BrowseProps) {
  // `push` rather than nuqs's default `replace`: §7.4 wants the back button to restore the previous query, and a
  // replaced entry leaves it going back to whatever page the reader arrived from.
  const [state] = useQueryStates(searchParsers, { history: 'push' })
  // The reader's store, from the cookie the server also reads (ADR 0043): the same key the server dehydrated the
  // first page under, so the first view fetches nothing.
  const [store] = useStore()
  const t = useTranslations('hub')
  const words = useTranslations('app')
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

  // An address that asks for nothing shows the shelves the server rendered, and fetches nothing; a reader who
  // reaches that address by clearing the box, with no shelves in hand, gets the whole catalogue newest first.
  const showFront = props.front !== undefined && isFront(state)
  const results = useQuery({
    queryKey: searchKey(query),
    enabled: !showFront,
    queryFn: async () => {
      const response = await fetch(searchPath(query))
      if (!response.ok) {
        throw new Error(`search failed with ${response.status}`)
      }
      // Typed rather than parsed. The handler validates its own payload against `searchResponseSchema` before it
      // serialises, so a second check here would prove nothing the server has not already proved — and it would
      // put the whole of zod, ninety-seven kilobytes of it, into every visitor's browser.
      const body: SearchResponse = await response.json()
      return body
    },
    // Without this every keystroke empties the list and the page jumps. §7.4.
    placeholderData: keepPreviousData
  })

  const listings = (results.data?.results ?? []).map((result) => ({
    app: {
      bundleId: result.bundleId,
      name: result.name,
      ...(result.subtitle === undefined ? {} : { subtitle: result.subtitle }),
      ...(result.developer === undefined ? {} : { developer: result.developer }),
      ...(result.beta === undefined ? {} : { beta: result.beta }),
      ...(result.tint === undefined ? {} : { tint: result.tint }),
      ...(result.iconUrl === undefined ? {} : { iconUrl: result.iconUrl }),
      ...(result.category === undefined ? {} : { category: result.category }),
      ...(result.sensitive === true ? { sensitive: true } : {}),
      screenshots: []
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
      ) : (
        <SearchResults
          results={listings}
          countLabel={t('resultCount', { count: results.data?.total ?? 0 })}
          getLabel={t('view')}
          emptyTitle={t('searchEmptyTitle')}
          emptyBody={t('searchEmptyBody')}
          revealLabel={notices('reveal')}
          pending={results.isPlaceholderData}
        />
      )}
    </div>
  )
}
