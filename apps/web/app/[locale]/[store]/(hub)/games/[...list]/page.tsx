import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cn } from '@altshelf/ui/lib/utils'
import { JsonLd } from '@/components/json-ld'
import { EmptyState } from '@/components/storefront/empty-state'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { permanentRedirect } from '@/i18n/navigation'
import { HubChrome } from '@/modules/hub/chrome'
import { canonicalOf, isWrittenOut, listHref, placeOf } from '@/modules/hub/list-address'
import { sortedApps, SortedList } from '@/modules/hub/sorted-list'
import { breadcrumbs, collection } from '@/modules/seo/structured-data'
import { appLinks } from '@/modules/seo/trails'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorePill } from '@/modules/shell/store-pill'
import { GAMES_HREF, GAMES_LIST } from '@/modules/shell/tabs'
import { pageMetadata } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/games/[...list]'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const place = placeOf(params.list)
  if (place === undefined || (await sortedApps('games', 'all', place)) === null) {
    return {}
  }
  const t = await getTranslations('hub')

  return pageMetadata({
    title: place.page === 1 ? t('games') : t('metaPage', { title: t('games'), page: place.page }),
    description: t('gamesLede'),
    canonical: canonicalOf(GAMES_LIST, place),
    picture: GAMES_HREF
  })
}

/** Every game as one list, where the shelves of Games lead: `/games/recent`, and its further pages. */
export default async function GamesListPage(props: PageProps<'/[locale]/[store]/games/[...list]'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const place = placeOf(params.list)
  if (place === undefined) {
    notFound()
  }
  if (!isWrittenOut(GAMES_LIST, params.list, place)) {
    permanentRedirect({ href: listHref(GAMES_LIST, place), locale: params.locale })
  }
  const store = storeOf(params.store)
  const apps = await sortedApps('games', store, place)
  if (apps === null) {
    notFound()
  }
  const t = await getTranslations('hub')
  const words = await getTranslations('app')

  return (
    <HubChrome
      section='games'
      hero={
        <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
          <PageTitle
            title={t('games')}
            back={{ href: GAMES_HREF, label: words('back') }}
            accessory={<StorePill known={store} />}
          />
        </div>
      }
    >
      <div className='mx-auto max-w-(--measure) px-(--gutter) pt-1.25 pb-6 lg:pb-8'>
        {apps.total === 0 ? (
          <EmptyState title={t('categoryEmptyTitle')} body={t('categoryEmptyBody', { category: t('games') })} />
        ) : (
          await SortedList({ list: GAMES_LIST, apps, label: t('games') })
        )}
      </div>
      <JsonLd
        data={[
          collection({
            path: canonicalOf(GAMES_LIST, place),
            name: t('games'),
            description: t('gamesLede'),
            items: appLinks(apps.listings)
          }),
          breadcrumbs([{ name: t('games'), path: GAMES_HREF }])
        ]}
      />
    </HubChrome>
  )
}
