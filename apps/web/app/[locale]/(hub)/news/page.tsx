import { Suspense } from 'react'
import type { Metadata } from 'next'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import { Skeleton } from '@altshelf/ui/components/skeleton'
import { cn } from '@altshelf/ui/lib/utils'
import { AppIcon } from '@/components/storefront/app-icon'
import { AppRow } from '@/components/storefront/app-row'
import { EmptyState } from '@/components/storefront/empty-state'
import { NewsCard } from '@/components/storefront/news-card'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { SourceIcon } from '@/components/storefront/source-icon'
import { hub } from '@/data/hub'
import { currentStore } from '@/data/store'
import { Link } from '@/i18n/navigation'
import { HubChrome } from '@/modules/hub/chrome'
import { toNewsView } from '@/modules/hub/news-view'
import { pageMetadata } from '@/modules/storefront/metadata'

/** How many items one page of the hub's news shows. */
const PAGE_SIZE = 50

/** The grid the cards sit in: one on a phone, two on a tablet, three on a desktop (§19.3). */
const GRID = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5'

export async function generateMetadata(props: PageProps<'/[locale]/news'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return pageMetadata({ title: t('newsTitle'), description: t('newsLede'), canonical: '/news' })
}

/**
 * The items, which are the only part of this page that needs the catalogue.
 *
 * Its own component inside `<Suspense>` so the page is a static shell that streams its data (§7.2). Reading the
 * catalogue above the boundary makes the whole route build-time work, and a build has no database.
 */
async function Items() {
  const items = await hub().news(PAGE_SIZE, await currentStore())
  const t = await getTranslations('hub')
  const words = await getTranslations('source')
  const app = await getTranslations('app')
  const notices = await getTranslations('notices')
  const format = await getFormatter()

  if (items.length === 0) {
    return <EmptyState title={t('newsEmptyTitle')} body={t('newsEmptyBody')} />
  }

  return (
    <div className={GRID}>
      {items.map((item) => (
        // `min-w-0`: a clamped line's minimum width is the whole line, and the column would grow to it.
        <div key={`${item.sourceSlug}-${item.id}`} className='flex min-w-0 flex-col gap-2'>
          <NewsCard
            item={toNewsView(format, item, { pinned: words('newsPinned') })}
            // A card without a picture stands the named app's icon on the tint, else the source's (2026-09-07).
            icon={
              item.imageUrl !== undefined ? undefined : item.listing === undefined ? (
                <SourceIcon source={item.source} size='hero' />
              ) : (
                <AppIcon app={item.listing.app} size='hero' revealLabel={notices('reveal')} />
              )
            }
            app={
              item.listing === undefined ? undefined : (
                <AppRow
                  compact
                  listing={item.listing}
                  label={t('view')}
                  betaLabel={app('beta')}
                  href={`/apps/${encodeURIComponent(item.listing.app.bundleId)}`}
                  revealLabel={notices('reveal')}
                />
              )
            }
          />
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

/** What the shell shows while the news is on its way: cards in the grid's own geometry. */
function ItemsSkeleton() {
  return (
    <div data-slot='news-skeleton' className={GRID}>
      {[0, 1, 2, 3, 4, 5].map((card) => (
        <Skeleton key={card} className='aspect-video w-full rounded-xl' />
      ))}
    </div>
  )
}

/**
 * The catalogue's news, across every source (§19.7).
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
    <HubChrome
      section='news'
      hero={
        <div className={cn('mx-auto max-w-7xl', PAGE_TITLE_INSET)}>
          <PageTitle title={t('newsTitle')} />
        </div>
      }
    >
      <div className='mx-auto flex max-w-7xl flex-col gap-6 px-6.25 py-6 lg:px-10 lg:pt-4 lg:pb-8'>
        <Suspense fallback={<ItemsSkeleton />}>
          <Items />
        </Suspense>
      </div>
    </HubChrome>
  )
}
