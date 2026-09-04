import { Suspense } from 'react'
import type { Metadata } from 'next'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import type { NewsItemView } from '@altshelf/constants/catalog'
import { Skeleton } from '@altshelf/ui/components/skeleton'
import { EmptyState } from '@/components/storefront/empty-state'
import { NewsCard } from '@/components/storefront/news-card'
import { SectionHeader } from '@/components/storefront/section-header'
import { hub } from '@/data/hub'
import type { HubNewsItem } from '@/data/hub-types'
import { Link } from '@/i18n/navigation'
import type { Formatter } from '@/i18n/size'
import { HubChrome } from '@/modules/hub/chrome'
import { pageMetadata } from '@/modules/storefront/metadata'

/** How many items one page of the hub's news shows. */
const PAGE_SIZE = 50

export async function generateMetadata(props: PageProps<'/[locale]/news'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return pageMetadata({ title: t('newsTitle'), description: t('newsLede'), canonical: '/news' })
}

const toView = (format: Formatter, item: HubNewsItem): NewsItemView => ({
  id: item.id,
  title: item.title,
  ...(item.caption === undefined ? {} : { caption: item.caption }),
  dateLabel: item.date === undefined ? '' : format.dateTime(new Date(item.date), 'short'),
  ...(item.url === undefined ? {} : { url: item.url }),
  ...(item.imageUrl === undefined ? {} : { imageUrl: item.imageUrl }),
  ...(item.bundleId === undefined ? {} : { bundleId: item.bundleId })
})

/**
 * The items, which are the only part of this page that needs the catalogue.
 *
 * Its own component inside `<Suspense>` so the page is a static shell that streams its data (§7.2). Reading the
 * catalogue above the boundary makes the whole route build-time work, and a build has no database.
 */
async function Items() {
  const items = await hub().news(PAGE_SIZE)
  const t = await getTranslations('hub')
  const format = await getFormatter()

  if (items.length === 0) {
    return <EmptyState title={t('newsEmptyTitle')} body={t('newsEmptyBody')} />
  }

  return (
    <div className='grid gap-4 lg:grid-cols-2'>
      {items.map((item) => (
        <div key={`${item.sourceSlug}-${item.id}`} className='flex flex-col gap-1.5'>
          <NewsCard item={toView(format, item)} />
          {/* Beside the card rather than inside it: who published an item is the hub's context, and a source's
              own news page has no use for a byline naming itself. */}
          <Link
            href={`/sources/${item.sourceSlug}`}
            className='self-start text-sm font-medium text-muted-foreground hover:text-foreground'
          >
            {item.sourceName}
          </Link>
        </div>
      ))}
    </div>
  )
}

/** What the shell shows while the news is on its way. */
function ItemsSkeleton() {
  return (
    <div data-slot='news-skeleton' className='grid gap-4 lg:grid-cols-2'>
      {[0, 1, 2, 3].map((card) => (
        <Skeleton key={card} className='h-56 w-full rounded-2xl' />
      ))}
    </div>
  )
}

/**
 * The catalogue's news, across every source.
 *
 * Whose news it shows is a decision this milestone took: the only news in the database is the news sources
 * publish, and AltShelf's own announcement post needs a store of its own, which arrives with milestone 8. Every
 * item here is a publisher's own words and passes through untranslated (§18.4).
 */
export default async function News(props: PageProps<'/[locale]/news'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return (
    <HubChrome section='news'>
      <div className='mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:px-10 lg:py-10'>
        <header>
          <SectionHeader title={t('newsTitle')} level={1} />
          <p className='text-muted-foreground'>{t('newsLede')}</p>
        </header>

        <Suspense fallback={<ItemsSkeleton />}>
          <Items />
        </Suspense>
      </div>
    </HubChrome>
  )
}
