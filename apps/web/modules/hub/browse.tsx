'use client'

import * as React from 'react'
import { useTranslations } from 'next-intl'
import { Search01Icon, WifiOff01Icon } from '@hugeicons/core-free-icons'
import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import { useQueryStates } from 'nuqs'
import { Button } from '@altshelf/ui/components/button'
import { EmptyState } from '@/components/storefront/empty-state'
import { useOnline } from '@/hooks/use-online'
import { useStore } from '@/hooks/use-store'
import { answeredWords } from '@/modules/hub/answered-words'
import { fromApiListing, fromApiSource } from '@/modules/hub/api-listing'
import { askSearch } from '@/modules/hub/ask-search'
import { searchKey } from '@/modules/hub/search-key'
import { isFront, queryOf, searchParsers } from '@/modules/hub/search-params'
import { SearchResults } from '@/modules/hub/search-results'
import { labelWordsOf } from '@/modules/shell/labels'
import type { StoreFilter } from '@/modules/shell/preferences'
import { trustLabelsOf } from '@/modules/storefront/trust-words'

/**
 * The one genuinely interactive surface on the site.
 *
 * The URL is the state (§7.4), so a link a reader copies carries their filters and the back button restores them.
 * The search field lives in the sidebar, or over the results on a phone, and speaks to this island through the address
 * alone; the previous page stays visible while the next is in flight, and the results come from `/api/v1/search` —
 * the same endpoint anyone else can call.
 *
 * The first page is already in the query cache: the server rendered it and dehydrated it, so this fetches nothing
 * until the reader changes something.
 */
interface BrowseProps {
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

/** How many of the nearest names a search that found nothing offers. */
const CLOSEST = 2

interface UnreachableProps {
  isPending: boolean
  onRetry: () => void
}

/** The search was not answered, which says nothing about the words. */
function Unreachable(props: UnreachableProps) {
  const t = useTranslations('hub')
  const offline = useTranslations('pwa')
  const isOnline = useOnline()

  return (
    <div role='status'>
      <EmptyState
        icon={isOnline ? Search01Icon : WifiOff01Icon}
        title={isOnline ? t('searchUnreachable') : offline('offlineTitle')}
        body={isOnline ? t('searchUnreachableBody') : t('searchOfflineBody')}
        action={
          <Button
            variant='pill'
            size='pill'
            // Not `disabled`, which would put the focus on the page.
            aria-busy={props.isPending}
            aria-disabled={props.isPending}
            className='aria-busy:opacity-60'
            {...(props.isPending ? {} : { onClick: props.onRetry })}
          >
            {t('retry')}
          </Button>
        }
      />
    </div>
  )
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
  const labels = useTranslations('labels')
  const source = useTranslations('source')
  const get = useTranslations('get')
  const offline = useTranslations('pwa')
  const notices = useTranslations('notices')

  const query = queryOf(state, store)

  // An address that asks for nothing shows the shelves the server rendered, and fetches nothing. A reader who
  // reaches that address by clearing the box was sent to the server for the shelves (`sidebar.tsx`), so with none
  // in hand this shows nothing rather than the whole catalogue for the moment the page takes to arrive.
  const front = isFront(state)
  const showFront = props.front !== undefined && front
  const results = useInfiniteQuery({
    queryKey: searchKey(query),
    enabled: !front,
    initialPageParam: 0,
    queryFn: ({ pageParam }) => askSearch(pageParam > 0 ? { ...query, offset: pageParam } : query),
    // The rest, page by page under a Show more: the endpoint says where the next page starts, or that there is none.
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    // Without this every keystroke empties the list and the page jumps. §7.4.
    placeholderData: keepPreviousData,
    // Once, and not the usual three times: a reader is waiting, and the page has a button that asks again.
    retry: 1
  })

  const pages = results.data?.pages ?? []
  const first = pages[0]
  const listings = pages.flatMap((page) => page.results).map(fromApiListing)
  const isAnswered = results.data !== undefined && !results.isPlaceholderData
  // Without a network the query waits for one, and would say nothing until it came.
  const isRefused = !isAnswered && (results.isError || results.fetchStatus === 'paused')
  // Still so while it tries again, so the button that was pressed stays, and the focus with it.
  const asked = JSON.stringify(searchKey(query))
  const [refused, setRefused] = React.useState<string>()
  if (isRefused && refused !== asked) {
    setRefused(asked)
  } else if (isAnswered && refused !== undefined) {
    setRefused(undefined)
  }
  const hasFailed = isRefused || (!isAnswered && refused === asked)

  // What is on the page is the answer to these, and the words in the field may be newer. Set while it renders, so no paint
  // has a new word over an old answer.
  const [answeredFor, setAnsweredFor] = React.useState(state.q)
  if (isAnswered && answeredFor !== state.q) {
    setAnsweredFor(state.q)
  }
  const words = answeredFor.trim()

  // The title is in another part of the page. Before the paint, so it is never the title of the results before.
  const named = front ? '' : hasFailed ? null : words
  React.useLayoutEffect(() => {
    answeredWords.set(named)
  }, [named])
  React.useEffect(() => () => answeredWords.set(undefined), [])

  // A name that is only near is no result: the page says it found nothing, and offers the two closest.
  const isLoose = first?.loose === true
  const appsTotal = isLoose ? 0 : (first?.total ?? 0)
  const sources = (first?.sources ?? []).map(fromApiSource)
  const sourcesTotal = first?.sourcesTotal ?? 0

  return (
    <div data-slot='browse' aria-busy={!front && results.isFetching} className='flex flex-col gap-4'>
      {showFront ? (
        props.front
      ) : front ? null : hasFailed ? (
        <Unreachable isPending={results.isFetching} onRetry={() => void results.refetch()} />
      ) : results.data === undefined ? null : (
        <SearchResults
          results={isLoose ? [] : listings}
          countLabel={
            words === ''
              ? t('resultCount', { count: appsTotal })
              : t('foundCount', { apps: appsTotal, sources: sourcesTotal })
          }
          getLabel={source('get')}
          emptyTitle={words === '' ? t('searchEmptyTitle') : t('nothingFor', { query: words })}
          emptyBody={words === '' ? t('searchEmptyBody') : t('nothingForBody')}
          {...(words === ''
            ? {}
            : {
                search: {
                  sources: sources.map((entry) => ({
                    source: entry,
                    appCountLabel: source('appCount', { count: entry.appCount })
                  })),
                  hasMoreSources: sourcesTotal > sources.length,
                  closest: isLoose ? listings.slice(0, CLOSEST) : [],
                  trustLabels: trustLabelsOf(source),
                  words: {
                    show: t('showKinds'),
                    all: t('showAll'),
                    apps: t('apps'),
                    sources: t('sources'),
                    showApps: t('showApps', { count: appsTotal }),
                    showSources: t('showSources', { count: sourcesTotal }),
                    closest: t('closestMatches'),
                    submit: t('submitLink'),
                    add: get('add'),
                    everySource: t('browseSources')
                  }
                }
              })}
          labelWords={labelWordsOf(labels)}
          revealLabel={notices('reveal')}
          pending={results.isPlaceholderData}
          {...(results.hasNextPage && !isLoose
            ? {
                more: {
                  label: results.isFetchNextPageError ? t('retry') : t('showMore'),
                  pending: results.isFetchingNextPage,
                  // Without a network it waits for one, and goes on by itself.
                  failure:
                    results.isFetchingNextPage && results.fetchStatus === 'paused'
                      ? offline('offlineTitle')
                      : results.isFetchNextPageError
                        ? t('searchUnreachable')
                        : undefined,
                  onMore: () => void results.fetchNextPage()
                }
              }
            : {})}
        />
      )}
    </div>
  )
}
