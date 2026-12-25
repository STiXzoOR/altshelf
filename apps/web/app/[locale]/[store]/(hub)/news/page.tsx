import type { Metadata } from 'next'
import { getTranslations, setRequestLocale } from 'next-intl/server'
import { cn } from '@altshelf/ui/lib/utils'
import { JsonLd } from '@/components/json-ld'
import { EmptyState } from '@/components/storefront/empty-state'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { hub } from '@/data/hub'
import { HubChrome } from '@/modules/hub/chrome'
import { NEWS_GRID, NewsTile } from '@/modules/hub/news-tile'
import { breadcrumbs } from '@/modules/seo/structured-data'
import { storeOf } from '@/modules/shell/store-cookie'
import { pageMetadata } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

/** How many items one page of the hub's news shows. */
const PAGE_SIZE = 50

export async function generateMetadata(props: PageProps<'/[locale]/[store]/news'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return pageMetadata({ title: t('newsTitle'), description: t('newsLede'), canonical: '/news' })
}

/**
 * The catalogue's news, across every source: the way back to Today, the title with its line, then a card for each item,
 * newest first.
 *
 * The only news in the database is what sources publish, so every item is a publisher's own words and passes through
 * untranslated (§18.4). Each card leads to the item's own page.
 */
export default async function News(props: PageProps<'/[locale]/[store]/news'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const items = await hub().news(PAGE_SIZE, storeOf(params.store))
  const t = await getTranslations('hub')
  const words = await getTranslations('app')

  return (
    <HubChrome
      section='today'
      hero={
        <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
          <PageTitle title={t('newsTitle')} lede={t('newsLede')} back={{ href: '/', label: words('back') }} />
        </div>
      }
    >
      <div className='mx-auto max-w-(--measure) px-(--gutter) py-6 lg:pt-4 lg:pb-8'>
        {items.length === 0 ? (
          <EmptyState title={t('newsEmptyTitle')} body={t('newsEmptyBody')} />
        ) : (
          <div data-slot='news-grid' className={NEWS_GRID}>
            {items.map((item) => (
              <NewsTile key={`${item.sourceSlug}-${item.id}`} item={item} source={item.source} listing={item.listing} />
            ))}
          </div>
        )}
      </div>
      <JsonLd data={[breadcrumbs(params.locale, [{ name: t('newsTitle'), path: '/news' }])]} />
    </HubChrome>
  )
}
