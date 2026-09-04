import { Suspense } from 'react'
import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Skeleton } from '@altshelf/ui/components/skeleton'
import { SectionHeader } from '@/components/storefront/section-header'
import { BrowseResults } from '@/modules/hub/browse-results'
import { HubChrome } from '@/modules/hub/chrome'
import { pageMetadata } from '@/modules/storefront/metadata'

export async function generateMetadata(props: PageProps<'/[locale]/apps'>): Promise<Metadata> {
  const routeParams = await props.params
  setRequestLocale(routeParams.locale)
  const t = await getTranslations('hub')

  return pageMetadata({ title: t('browseTitle'), description: t('browseLede'), canonical: '/apps' })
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
          <BrowseResults searchParams={props.searchParams} />
        </Suspense>
      </div>
    </HubChrome>
  )
}
