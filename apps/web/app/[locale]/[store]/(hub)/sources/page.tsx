import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cn } from '@altshelf/ui/lib/utils'
import { submitSource } from '@/actions/submit-source'
import { JsonLd } from '@/components/json-ld'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { hub } from '@/data/hub'
import { HubChrome } from '@/modules/hub/chrome'
import { directoryPlace, DirectoryResults } from '@/modules/hub/directory-results'
import { breadcrumbs } from '@/modules/seo/structured-data'
import { storeOf } from '@/modules/shell/store-cookie'
import { STORE_NAME_KEYS } from '@/modules/shell/store-names'
import { StorePill } from '@/modules/shell/store-pill'
import { pageMetadata } from '@/modules/storefront/metadata'
import { SubmitDialog } from '@/modules/submit/submit-dialog'

/** The address is the page's state, so it is rendered per query, and the edge keeps each (ADR 0048). */
export const dynamic = 'force-dynamic'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/sources'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  const place = await directoryPlace(props.searchParams)

  return pageMetadata({
    title: place.page === 1 ? t('sourcesTitle') : t('metaPage', { title: t('sourcesTitle'), page: place.page }),
    description: t('sourcesLede'),
    canonical: place.path,
    picture: '/sources'
  })
}

/** The directory (redesign §5). What narrows it and the page of it are the address, which its results read. */
export default async function Directory(props: PageProps<'/[locale]/[store]/sources'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')
  const store = storeOf(params.store)
  const [total, health] = await Promise.all([hub().directoryTotal(store), hub().health()])
  const lede =
    store === 'all'
      ? t('sourcesLine', { count: total })
      : t('sourcesLineStore', { count: total, store: (await getTranslations('app'))(STORE_NAME_KEYS[store]) })

  return (
    <HubChrome
      section='sources'
      hero={
        <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
          <PageTitle
            title={t('sourcesTitle')}
            accessory={<StorePill known={store} />}
            {...(total === 0 ? {} : { lede })}
          />
        </div>
      }
    >
      <div className='mx-auto flex max-w-(--measure) flex-col gap-6 px-(--gutter) pt-2 pb-6 lg:pt-4 lg:pb-8'>
        {await DirectoryResults({ searchParams: props.searchParams, store, total, health })}
      </div>
      <JsonLd data={[breadcrumbs(params.locale, [{ name: t('sourcesTitle'), path: '/sources' }])]} />
      {/* Submitting a source (§10) is a dialog over this page, open when the address says `?submit=true`. */}
      <SubmitDialog action={submitSource} />
    </HubChrome>
  )
}
