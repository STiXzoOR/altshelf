import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { CATEGORIES } from '@altshelf/core/categories'
import { EmptyState } from '@/components/storefront/empty-state'
import { PageTitle } from '@/components/storefront/page-title'
import { hub } from '@/data/hub'
import { permanentRedirect } from '@/i18n/navigation'
import { categoryKey } from '@/modules/hub/categories'
import { CategoryFrontView } from '@/modules/hub/category-front'
import { HubChrome } from '@/modules/hub/chrome'
import { storeOf } from '@/modules/shell/store-cookie'
import { StorePill } from '@/modules/shell/store-pill'
import { GAMES_HREF } from '@/modules/shell/tabs'
import { pageMetadata } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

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
 * One category: its name as the title, its featured apps as the hero carousel over the page wash, then the shelves.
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
  const front = await hub().categoryFront(category, storeOf(params.store))
  if (front === null) {
    notFound()
  }
  const t = await getTranslations('app')
  const nav = await getTranslations('hub')
  const title = t(categoryKey(category))
  // A category with nothing the reader's store can install has the page and one empty state under its title
  // (ADR 0043): the address is right, the store is the reason. Awaited rather than rendered, as the Apps front is:
  // the view is a server component and the chrome's children reach a client tree.
  const view =
    front.recent.length === 0 ? (
      <EmptyState title={nav('categoryEmptyTitle')} body={nav('categoryEmptyBody', { category: title })} />
    ) : (
      await CategoryFrontView({ front, title })
    )

  return (
    <HubChrome category={category}>
      {/* Not positioned: the wash measures against the chrome's root, and a positioned body would clip it to the centred
          column. */}
      <div data-slot='category-body' className='mx-auto max-w-7xl px-(--gutter) pb-6 lg:pb-8'>
        <div data-slot='category-title'>
          <PageTitle title={title} accessory={<StorePill known={storeOf(params.store)} />} />
        </div>
        <div className='pt-3.25'>{view}</div>
      </div>
    </HubChrome>
  )
}
