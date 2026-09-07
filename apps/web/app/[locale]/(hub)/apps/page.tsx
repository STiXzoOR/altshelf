import { Suspense } from 'react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Skeleton } from '@altshelf/ui/components/skeleton'
import { cn } from '@altshelf/ui/lib/utils'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { BrowseResults } from '@/modules/hub/browse-results'
import { BrowseTitle } from '@/modules/hub/browse-title'
import { HubChrome } from '@/modules/hub/chrome'
import { pageMetadata } from '@/modules/storefront/metadata'

export async function generateMetadata(props: PageProps<'/[locale]/apps'>): Promise<Metadata> {
  const routeParams = await props.params
  setRequestLocale(routeParams.locale)
  const t = await getTranslations('hub')

  return pageMetadata({ title: t('browseTitle'), description: t('browseLede'), canonical: '/apps' })
}

/** What the shell shows while the results are on their way: the chips, then a lockup grid (§19.3). */
function ResultsSkeleton() {
  return (
    <div data-slot='browse-skeleton' className='flex flex-col gap-4'>
      <Skeleton className='h-8 w-64 rounded-full' />
      <Skeleton className='h-4 w-20' />
      <div className='grid gap-2 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-5 lg:gap-y-6 2xl:grid-cols-4'>
        {[0, 1, 2, 3, 4, 5].map((row) => (
          <Skeleton key={row} className='h-16 rounded-xl' />
        ))}
      </div>
    </div>
  )
}

/**
 * Browse and search (§19.7): the Apps tab, which is never empty.
 *
 * The search field sits in the title, in the static shell. The first page is rendered on the server from the URL
 * and handed to the island already in its cache, so a visitor arriving on a link sees results in the HTML and the
 * island fetches nothing until they change something — and an empty query is the whole catalogue, newest first,
 * through the same handler (§7.4, decision 5 of the milestone 4b plan).
 */
export default async function BrowsePage(props: PageProps<'/[locale]/apps'>) {
  const routeParams = await props.params
  setRequestLocale(routeParams.locale)
  const t = await getTranslations('hub')

  return (
    <HubChrome
      section='apps'
      hero={
        <div className={cn('mx-auto max-w-7xl', PAGE_TITLE_INSET)}>
          {/* "Results for “…”" over a search, as apps.apple.com names its search page; the plain title is the
              shell's, so the word arrives with the results rather than making the route dynamic (§7.2). */}
          <Suspense fallback={<PageTitle title={t('browseTitle')} />}>
            <BrowseTitle searchParams={props.searchParams} />
          </Suspense>
        </div>
      }
    >
      <div
        data-slot='browse-body'
        // The Apps dump: the chips 3 under the title box on a phone and a tablet, 11 from lg.
        className='mx-auto flex max-w-7xl flex-col gap-6 px-6.25 pt-0.75 pb-6 lg:px-10 lg:pt-2.75 lg:pb-8'
      >
        <Suspense fallback={<ResultsSkeleton />}>
          <BrowseResults searchParams={props.searchParams} />
        </Suspense>
      </div>
    </HubChrome>
  )
}
