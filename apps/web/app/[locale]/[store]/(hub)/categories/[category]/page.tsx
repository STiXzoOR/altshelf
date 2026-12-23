import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { CATEGORIES } from '@altshelf/core/categories'
import { cn } from '@altshelf/ui/lib/utils'
import { EmptyState } from '@/components/storefront/empty-state'
import { PAGE_TITLE_INSET } from '@/components/storefront/page-title'
import { hub } from '@/data/hub'
import { categoryKey } from '@/modules/hub/categories'
import { CategoryFrontView } from '@/modules/hub/category-front'
import { HubChrome } from '@/modules/hub/chrome'
import { storeOf } from '@/modules/shell/store-cookie'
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
 * One category, as `apps.apple.com`'s grouping page (§20.8): the name as the title, the category's featured apps
 * as the hero carousel under the ambient background, then the shelves.
 *
 * On a phone the title is overlaid on the hero, as `with-overlaid-title` places it — absolute at 25 / 12 in white
 * over the card's top; from `sm` it is the ordinary title box above the strip, with the card 13 under it.
 */
export default async function CategoryPage(props: PageProps<'/[locale]/[store]/categories/[category]'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const category = known(params.category)
  if (category === undefined) {
    notFound()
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

  // The title lies over the hero only where there is one to lie over; a category with nothing to feature keeps
  // the ordinary title box at every width.
  const overlaid = front.featured.length > 0

  return (
    <HubChrome category={category}>
      {/* Not positioned: the overlaid title and the ambient background both measure against the chrome, so the
          wash runs to both edges and under the sidebar, and is not the centred column with hard edges on a wide
          screen (2026-09-07). */}
      <div data-slot='category-body' className='mx-auto max-w-7xl px-(--gutter) pb-6 lg:pb-8'>
        <div
          data-slot='category-title'
          className={cn(
            overlaid &&
              cn(
                'absolute inset-x-0 top-[env(safe-area-inset-top)] z-10 sm:static',
                PAGE_TITLE_INSET,
                'sm:px-0 lg:px-0'
              )
          )}
        >
          <header data-slot='page-title' className={overlaid ? 'pt-3 sm:py-2.75' : 'py-2.75'}>
            <h1
              data-slot='page-title-heading'
              className={cn(
                'text-large-title font-bold',
                // Over the artwork, white .92 with the App Store's plus-lighter blend, as its overlaid title is.
                overlaid && 'text-white/92 mix-blend-plus-lighter sm:text-foreground sm:mix-blend-normal'
              )}
            >
              {title}
            </h1>
          </header>
        </div>
        {/* The hero card 13 under the title box from sm, as the grouping page's is; on a phone the strip starts at
            the top, under the overlaid title. */}
        <div className={overlaid ? 'sm:pt-3.25' : 'pt-3.25'}>{view}</div>
      </div>
    </HubChrome>
  )
}
