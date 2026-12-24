import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { createSearchParamsCache } from 'nuqs/server'
import { CATEGORIES } from '@altshelf/core/categories'
import { EmptyState } from '@/components/storefront/empty-state'
import { PageTitle } from '@/components/storefront/page-title'
import { hub } from '@/data/hub'
import { permanentRedirect } from '@/i18n/navigation'
import { categoryKey } from '@/modules/hub/categories'
import { CategoryFrontView } from '@/modules/hub/category-front'
import { categoryParsers } from '@/modules/hub/category-params'
import { HubChrome } from '@/modules/hub/chrome'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorePill } from '@/modules/shell/store-pill'
import { GAMES_HREF } from '@/modules/shell/tabs'
import { pageMetadata } from '@/modules/storefront/metadata'

/** The list's order and page are the address's, so it is rendered per query, and the edge keeps each (ADR 0048). */
export const dynamic = 'force-dynamic'

/** Sixteen rows of three, or twenty-four of two. */
const PAGE_SIZE = 48

const query = createSearchParamsCache(categoryParsers)

/** A category the catalogue documents, or nothing for a word somebody typed into the address. */
function known(category: string): string | undefined {
  return CATEGORIES.includes(category as (typeof CATEGORIES)[number]) ? category : undefined
}

export async function generateMetadata(props: PageProps<'/[locale]/[store]/categories/[category]'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const category = known(params.category)
  if (category === undefined) {
    return {}
  }
  const t = await getTranslations('app')

  return pageMetadata({
    title: t(categoryKey(category)),
    description: t(categoryKey(category)),
    canonical: `/categories/${category}`
  })
}

/**
 * One category: its name as the title with the way back to Apps, one hero card over the page wash, and one list.
 */
export default async function CategoryPage(props: PageProps<'/[locale]/[store]/categories/[category]'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const category = known(params.category)
  if (category === undefined) {
    notFound()
  }
  // Games was a category page until it had a page of its own (redesign §7.9). The store is in the reader's cookie and
  // not in the address, so it comes along.
  if (category === 'games') {
    permanentRedirect({ href: GAMES_HREF, locale: params.locale })
  }
  const store = storeOf(params.store)
  const front = await hub().categoryFront(category, store)
  if (front === null) {
    notFound()
  }
  const t = await getTranslations('app')
  const nav = await getTranslations('hub')
  const title = t(categoryKey(category))
  const state = query.parse(await props.searchParams)
  const pages = Math.max(1, Math.ceil(front.total / PAGE_SIZE))
  // A page past the end is the last one: a category shrinks, and a link to it stays.
  const page = Math.min(pages, Math.max(1, state.page))
  const listings =
    front.total === 0
      ? []
      : (
          await hub().search({
            q: '',
            category,
            ...(store === 'all' ? {} : { store }),
            sort: state.sort,
            offset: (page - 1) * PAGE_SIZE,
            limit: PAGE_SIZE
          })
        ).listings
  // A category with nothing the reader's store can install has the page and one empty state under its title
  // (ADR 0043): the address is right, the store is the reason. Awaited rather than rendered, as the Apps front is:
  // the view is a server component and the chrome's children reach a client tree.
  const view =
    front.total === 0 ? (
      <EmptyState title={nav('categoryEmptyTitle')} body={nav('categoryEmptyBody', { category: title })} />
    ) : (
      await CategoryFrontView({ front, title, listings, sort: state.sort, page, pages })
    )

  return (
    <HubChrome category={category}>
      {/* Not positioned: the wash measures against the chrome's root, and a positioned body would clip it to the centred
          column. */}
      <div data-slot='category-body' className='mx-auto max-w-7xl px-(--gutter) pb-6 lg:pb-8'>
        <div data-slot='category-title'>
          <PageTitle title={title} accessory={<StorePill known={store} />} back={{ href: '/apps', label: t('back') }} />
        </div>
        {view}
      </div>
    </HubChrome>
  )
}
