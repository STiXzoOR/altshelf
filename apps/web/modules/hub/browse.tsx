'use client'

import { useTranslations } from 'next-intl'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useQueryStates } from 'nuqs'
import { FilterBar, type FilterOption } from '@/components/storefront/filter-bar'
import { SearchField } from '@/components/storefront/search-field'
import type { SearchQuery } from '@/data/hub-types'
import type { SearchResponse } from '@/lib/api/search-schema'
import { categoryKey } from '@/modules/hub/categories'
import { searchKey, searchPath } from '@/modules/hub/search-key'
import { searchParsers } from '@/modules/hub/search-params'
import { SearchResults } from '@/modules/hub/search-results'

/**
 * The one genuinely interactive surface on the site.
 *
 * The URL is the state (§7.4), so a link a reader copies carries their filters and the back button restores them.
 * The field is debounced, the previous page stays visible while the next is in flight, and the results come from
 * `/api/v1/search` — the same endpoint anyone else can call.
 *
 * The first page is already in the query cache: the server rendered it and dehydrated it, so this fetches nothing
 * until the reader changes something.
 */
interface BrowseProps {
  /** Every category with something in it, for the chips. */
  categories: readonly string[]
}

/** §7.4: filtering runs when the typing stops, and 150 ms is the shortest pause that reads as deliberate. */
const DEBOUNCE_MS = 150

/** The chip that means "no category", which is a position of the control rather than a missing value. */
const ALL = 'all'

export function Browse(props: BrowseProps) {
  // `push` rather than nuqs's default `replace`: §7.4 wants the back button to restore the previous query, and a
  // replaced entry leaves it going back to whatever page the reader arrived from. The field is debounced, so a
  // word typed at speed costs one or two entries rather than one per keystroke.
  const [state, setState] = useQueryStates(searchParsers, { history: 'push' })
  const t = useTranslations('hub')
  const words = useTranslations('app')
  const notices = useTranslations('notices')

  const query: SearchQuery = {
    q: state.q,
    ...(state.store === 'all' ? {} : { store: state.store }),
    ...(state.category === null ? {} : { category: state.category }),
    ...(state.source === null ? {} : { source: state.source }),
    ...(state.trust === null ? {} : { trust: state.trust }),
    ...(state.flags.length === 0 ? {} : { flags: state.flags }),
    sort: state.sort
  }

  // An empty field is not a search. `/api/v1/search` requires a query and answers 400 without one, so fetching
  // here would be three retries and a rejected promise every time a reader lands on `/apps` or clears the box —
  // and the server answers an empty page for an empty query, so there is nothing to go and get.
  const hasQuery = state.q.trim() !== ''

  const results = useQuery({
    enabled: hasQuery,
    queryKey: searchKey(query),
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

  const options: readonly FilterOption<string>[] = [
    { value: ALL, label: t('allCategories') },
    ...props.categories.map((category) => ({ value: category, label: words(categoryKey(category)) }))
  ]

  const listings = (results.data?.results ?? []).map((result) => ({
    app: {
      bundleId: result.bundleId,
      name: result.name,
      ...(result.iconUrl === undefined ? {} : { iconUrl: result.iconUrl }),
      ...(result.category === undefined ? {} : { category: result.category }),
      ...(result.sensitive === true ? { sensitive: true } : {}),
      screenshots: []
    },
    kinds: result.kinds
  }))

  return (
    <div data-slot='browse' className='flex flex-col gap-4'>
      <SearchField
        label={t('searchLabel')}
        placeholder={t('searchPlaceholder')}
        delayMs={DEBOUNCE_MS}
        onSearch={(value) => void setState({ q: value })}
      />

      <FilterBar
        label={t('browseCategories')}
        options={options}
        value={state.category ?? ALL}
        onValueChange={(value) => void setState({ category: value === ALL ? null : value })}
      />

      <SearchResults
        results={listings}
        countLabel={t('resultCount', { count: results.data?.total ?? 0 })}
        getLabel={t('seeAll')}
        emptyTitle={t('searchEmptyTitle')}
        emptyBody={t('searchEmptyBody')}
        revealLabel={notices('reveal')}
        pending={results.isPlaceholderData}
      />
    </div>
  )
}
