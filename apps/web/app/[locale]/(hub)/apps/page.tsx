import { Suspense } from 'react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { dehydrate, HydrationBoundary } from '@tanstack/react-query'
import { createSearchParamsCache } from 'nuqs/server'
import { Skeleton } from '@altshelf/ui/components/skeleton'
import { SectionHeader } from '@/components/storefront/section-header'
import { hub } from '@/data/hub'
import type { SearchQuery } from '@/data/hub-types'
import { Browse } from '@/modules/hub/browse'
import { HubChrome } from '@/modules/hub/chrome'
import { getQueryClient } from '@/modules/hub/query-client'
import { searchKey } from '@/modules/hub/search-key'
import { searchParsers } from '@/modules/hub/search-params'
import { pageMetadata } from '@/modules/storefront/metadata'

const params = createSearchParamsCache(searchParsers)

export async function generateMetadata(props: PageProps<'/[locale]/apps'>): Promise<Metadata> {
  const routeParams = await props.params
  setRequestLocale(routeParams.locale)
  const t = await getTranslations('hub')

  return pageMetadata({ title: t('browseTitle'), description: t('browseLede'), canonical: '/apps' })
}

/**
 * The results, which are the only part of this page that depends on the query string.
 *
 * Its own component inside `<Suspense>` because reading `searchParams` anywhere above it would stop the whole
 * route prerendering: with Cache Components on, a page that reads the query string at the top is a page that
 * cannot be a static shell (§7.2). The chrome and the heading are prerendered; this streams in.
 */
interface ResultsProps {
  searchParams: PageProps<'/[locale]/apps'>['searchParams']
}

async function Results(props: ResultsProps) {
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

/** What the shell shows while the results are on their way. */
function ResultsSkeleton() {
  return (
    <div data-slot='browse-skeleton' className='flex flex-col gap-4'>
      <Skeleton className='h-10 w-full' />
      <Skeleton className='h-8 w-64' />
      <Skeleton className='h-64 w-full' />
    </div>
  )
}

/**
 * Browse and search.
 *
 * The first page is rendered on the server from the URL and handed to the island already in its cache, so a
 * visitor arriving on a link sees results in the HTML and the island fetches nothing until they change something.
 * §7.4.
 */
export default async function BrowsePage(props: PageProps<'/[locale]/apps'>) {
  const routeParams = await props.params
  setRequestLocale(routeParams.locale)
  const t = await getTranslations('hub')

  return (
    <HubChrome section='apps'>
      <div className='mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:px-10 lg:py-10'>
        <header>
          <SectionHeader title={t('browseTitle')} level={1} />
          <p className='text-muted-foreground'>{t('browseLede')}</p>
        </header>

        <Suspense fallback={<ResultsSkeleton />}>
          <Results searchParams={props.searchParams} />
        </Suspense>
      </div>
    </HubChrome>
  )
}
