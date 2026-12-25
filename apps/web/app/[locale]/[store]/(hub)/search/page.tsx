import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cn } from '@altshelf/ui/lib/utils'
import { JsonLd } from '@/components/json-ld'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { HubChrome } from '@/modules/hub/chrome'
import { HubSearchField } from '@/modules/hub/hub-search-field'
import { SearchTab } from '@/modules/hub/search-tab'
import { breadcrumbs } from '@/modules/seo/structured-data'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorePill } from '@/modules/shell/store-pill'
import { SEARCH_HREF } from '@/modules/shell/tabs'
import { pageMetadata } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/search'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return pageMetadata({ title: t('searchTitle'), description: t('searchLede'), canonical: SEARCH_HREF })
}

/** The Search tab (redesign §7.3). */
export default async function SearchPage(props: PageProps<'/[locale]/[store]/search'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const store = storeOf(params.store)
  const t = await getTranslations('hub')

  return (
    <HubChrome
      section='search'
      hero={
        <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
          <PageTitle title={t('searchTitle')} accessory={<StorePill known={store} />} />
          <HubSearchField />
        </div>
      }
    >
      <div data-slot='search-body' className='mx-auto max-w-(--measure) px-(--gutter) pt-4 pb-6 lg:pb-8'>
        {await SearchTab({ store })}
      </div>
      <JsonLd data={[breadcrumbs(params.locale, [{ name: t('searchTitle'), path: SEARCH_HREF }])]} />
    </HubChrome>
  )
}
