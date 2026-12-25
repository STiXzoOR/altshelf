import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cn } from '@altshelf/ui/lib/utils'
import { JsonLd } from '@/components/json-ld'
import { EmptyState } from '@/components/storefront/empty-state'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { permanentRedirect } from '@/i18n/navigation'
import { HubChrome } from '@/modules/hub/chrome'
import { canonicalOf, isReordered, isWrittenOut, listHref, placeOf } from '@/modules/hub/list-address'
import { sortedApps, SortedList } from '@/modules/hub/sorted-list'
import { breadcrumbs, collection } from '@/modules/seo/structured-data'
import { appLinks } from '@/modules/seo/trails'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorePill } from '@/modules/shell/store-pill'
import { CATALOGUE_LIST } from '@/modules/shell/tabs'
import { pageMetadata } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/catalogue/[[...list]]'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const place = placeOf(params.list)
  if (place === undefined || (await sortedApps(undefined, 'all', place)) === null) {
    return {}
  }
  const t = await getTranslations('hub')

  return pageMetadata({
    title: place.page === 1 ? t('catalogueTitle') : t('metaPage', { title: t('catalogueTitle'), page: place.page }),
    description: t('catalogueLede'),
    canonical: canonicalOf(CATALOGUE_LIST, place),
    picture: CATALOGUE_LIST.path,
    isLeftOut: isReordered(place)
  })
}

/**
 * Every app and every game as one list, behind Today's two shelves of them (redesign §7.6).
 *
 * Apps leaves games out and Games has nothing else, so neither is all of what those shelves show the start of.
 */
export default async function CataloguePage(props: PageProps<'/[locale]/[store]/catalogue/[[...list]]'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const place = placeOf(params.list)
  if (place === undefined) {
    notFound()
  }
  if (!isWrittenOut(CATALOGUE_LIST, params.list, place)) {
    permanentRedirect({ href: listHref(CATALOGUE_LIST, place), locale: params.locale })
  }
  const store = storeOf(params.store)
  const apps = await sortedApps(undefined, store, place)
  if (apps === null) {
    notFound()
  }
  const t = await getTranslations('hub')
  const words = await getTranslations('app')
  const title = t('catalogueTitle')

  return (
    <HubChrome
      section='today'
      hero={
        <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
          <PageTitle title={title} back={{ href: '/', label: words('back') }} accessory={<StorePill known={store} />} />
        </div>
      }
    >
      <div className='mx-auto max-w-(--measure) px-(--gutter) pt-1.25 pb-6 lg:pb-8'>
        {apps.total === 0 ? (
          <EmptyState
            title={t('emptyTitle')}
            // With a store chosen, the store is the reason (ADR 0043).
            body={store === 'all' ? t('emptyBody') : t('categoryEmptyBody', { category: title })}
          />
        ) : (
          await SortedList({ list: CATALOGUE_LIST, apps, label: title })
        )}
      </div>
      <JsonLd
        data={[
          collection(params.locale, {
            path: canonicalOf(CATALOGUE_LIST, place),
            name: title,
            description: t('catalogueLede'),
            items: appLinks(apps.listings)
          }),
          breadcrumbs(params.locale, [{ name: title, path: CATALOGUE_LIST.path }])
        ]}
      />
    </HubChrome>
  )
}
