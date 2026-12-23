import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { Skeleton } from '@altshelf/ui/components/skeleton'
import { cn } from '@altshelf/ui/lib/utils'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { BrowseResults } from '@/modules/hub/browse-results'
import { BrowseTitle } from '@/modules/hub/browse-title'
import { HubChrome } from '@/modules/hub/chrome'
import { storeOf } from '@/modules/shell/store-cookie'
import { pageMetadata } from '@/modules/storefront/metadata'

/** The address is the page's state, so it is rendered per query, and the edge keeps each (ADR 0048). */
export const dynamic = 'force-dynamic'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/apps'>): Promise<Metadata> {
  const routeParams = await props.params
  setRequestLocale(routeParams.locale)
  const t = await getTranslations('hub')

  return pageMetadata({ title: t('browseTitle'), description: t('browseLede'), canonical: '/apps' })
}

/** What the shell shows while the results are on their way: the chips, then a lockup grid (§19.3). */

/**
 * Browse and search (§19.7): the Apps tab, which is never empty.
 *
 * The search field sits in the title, in the static shell. The first page is rendered on the server from the URL
 * and handed to the island already in its cache, so a visitor arriving on a link sees results in the HTML and the
 * island fetches nothing until they change something — and an empty query is the whole catalogue, newest first,
 * through the same handler (§7.4, decision 5 of the milestone 4b plan).
 */
export default async function BrowsePage(props: PageProps<'/[locale]/[store]/apps'>) {
  const routeParams = await props.params
  setRequestLocale(routeParams.locale)

  return (
    <HubChrome
      section='apps'
      hero={
        <div className={cn('mx-auto max-w-7xl', PAGE_TITLE_INSET)}>
          {/* "Results for “…”" over a search, as apps.apple.com names its search page. Awaited rather than
              streamed: reading the address makes the route dynamic, and it renders in a millisecond (ADR 0044). */}
          {await BrowseTitle({ searchParams: props.searchParams, store: storeOf(routeParams.store) })}
        </div>
      }
    >
      <div
        data-slot='browse-body'
        // The Apps dump: the chips 3 under the title box on a phone and a tablet, 11 from lg.
        className='mx-auto flex max-w-7xl flex-col gap-6 px-(--gutter) pt-0.75 pb-6 lg:pt-2.75 lg:pb-8'
      >
        {await BrowseResults({ searchParams: props.searchParams, store: storeOf(routeParams.store) })}
      </div>
    </HubChrome>
  )
}
