import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { CATEGORIES } from '@altshelf/core/categories'
import { JsonLd } from '@/components/json-ld'
import { EmptyState } from '@/components/storefront/empty-state'
import { PageTitle } from '@/components/storefront/page-title'
import { hub } from '@/data/hub'
import { permanentRedirect } from '@/i18n/navigation'
import { categoryKey } from '@/modules/hub/categories'
import { CategoryFrontView } from '@/modules/hub/category-front'
import { HubChrome } from '@/modules/hub/chrome'
import { type AppList, canonicalOf, isReordered, isWrittenOut, listHref, placeOf } from '@/modules/hub/list-address'
import { sortedApps } from '@/modules/hub/sorted-list'
import { breadcrumbs, collection } from '@/modules/seo/structured-data'
import { appLinks } from '@/modules/seo/trails'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorePill } from '@/modules/shell/store-pill'
import { GAMES_HREF, GAMES_LIST } from '@/modules/shell/tabs'
import { pageMetadata } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

const listOf = (category: string): AppList => ({ path: `/categories/${category}`, isPlain: true })

/** A category the catalogue documents, or nothing for a word somebody typed into the address. */
function known(category: string): string | undefined {
  return CATEGORIES.includes(category as (typeof CATEGORIES)[number]) ? category : undefined
}

export async function generateMetadata(
  props: PageProps<'/[locale]/[store]/categories/[category]/[[...list]]'>
): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const category = known(params.category)
  const place = placeOf(params.list)
  if (category === undefined || place === undefined) {
    return {}
  }
  // A page that is not there has no address, and neither has a category nothing is in.
  const apps = await sortedApps(category, 'all', place)
  if (apps === null || apps.total === 0) {
    return {}
  }
  const t = await getTranslations('app')
  const hubWords = await getTranslations('hub')
  const name = t(categoryKey(category))

  return pageMetadata({
    title: place.page === 1 ? name : hubWords('metaPage', { title: name, page: place.page }),
    description: t('metaCategory', { category: name }),
    canonical: canonicalOf(listOf(category), place),
    picture: `/categories/${category}`,
    isLeftOut: isReordered(place)
  })
}

/**
 * One category: its name as the title with the way back to Apps, one hero card over the page wash, and one list. The rest
 * of the path is the list's order and page, and every other way to write one is sent to the one address it has.
 */
export default async function CategoryPage(props: PageProps<'/[locale]/[store]/categories/[category]/[[...list]]'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const category = known(params.category)
  const place = placeOf(params.list)
  if (category === undefined || place === undefined) {
    notFound()
  }
  // Games was a category page until it had a page of its own (redesign §7.9). The store is in the reader's cookie and
  // not in the address, so it comes along.
  if (category === 'games') {
    const href = params.list === undefined ? GAMES_HREF : listHref(GAMES_LIST, place)
    permanentRedirect({ href, locale: params.locale })
  }
  const list = listOf(category)
  if (!isWrittenOut(list, params.list, place)) {
    permanentRedirect({ href: listHref(list, place), locale: params.locale })
  }
  const store = storeOf(params.store)
  const [front, apps] = await Promise.all([hub().categoryFront(category, store), sortedApps(category, store, place)])
  if (front === null || apps === null) {
    notFound()
  }
  const t = await getTranslations('app')
  const nav = await getTranslations('hub')
  const title = t(categoryKey(category))
  // A category with nothing the reader's store can install has the page and one empty state under its title
  // (ADR 0043): the address is right, the store is the reason. Awaited rather than rendered, as the Apps front is:
  // the view is a server component and the chrome's children reach a client tree.
  const view =
    front.total === 0 ? (
      <EmptyState title={nav('categoryEmptyTitle')} body={nav('categoryEmptyBody', { category: title })} />
    ) : (
      await CategoryFrontView({ front, title, list, apps })
    )

  return (
    <HubChrome category={category}>
      {/* Not positioned: the wash measures against the chrome's root, and a positioned body would clip it to the centred
          column. */}
      <div data-slot='category-body' className='mx-auto max-w-(--measure) px-(--gutter) pb-6 lg:pb-8'>
        <div data-slot='category-title'>
          <PageTitle title={title} accessory={<StorePill known={store} />} back={{ href: '/apps', label: t('back') }} />
        </div>
        {view}
      </div>
      <JsonLd
        data={[
          collection(params.locale, {
            path: canonicalOf(list, place),
            name: title,
            description: t('metaCategory', { category: title }),
            items: appLinks(apps.listings)
          }),
          breadcrumbs(params.locale, [
            { name: nav('apps'), path: '/apps' },
            { name: title, path: list.path }
          ])
        ]}
      />
    </HubChrome>
  )
}
