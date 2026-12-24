import type { Metadata } from 'next'
import { getFormatter, getTranslations, setRequestLocale } from 'next-intl/server'
import { Skeleton } from '@altshelf/ui/components/skeleton'
import { cn } from '@altshelf/ui/lib/utils'
import { JsonLd } from '@/components/json-ld'
import { AppIcon } from '@/components/storefront/app-icon'
import { EmptyState } from '@/components/storefront/empty-state'
import { GetButton } from '@/components/storefront/get-flow'
import { IntentLink } from '@/components/storefront/intent-link'
import { Lockup } from '@/components/storefront/lockup'
import { NewsCard } from '@/components/storefront/news-card'
import { PAGE_TITLE_INSET, PageTitle } from '@/components/storefront/page-title'
import { SourceIcon } from '@/components/storefront/source-icon'
import { hub } from '@/data/hub'
import { HubChrome } from '@/modules/hub/chrome'
import { toNewsView } from '@/modules/hub/news-view'
import { breadcrumbs } from '@/modules/seo/structured-data'
import { labelWordsOf } from '@/modules/shell/labels'
import type { StoreFilter } from '@/modules/shell/preferences'
import { storeOf } from '@/modules/shell/store-cookie'
import { appTarget } from '@/modules/storefront/get-links'
import { pageMetadata } from '@/modules/storefront/metadata'

/** Rendered the first time it is asked for, then kept until the next deployment (ADR 0048). */
export const dynamic = 'error'

/** How many items one page of the hub's news shows. */
const PAGE_SIZE = 50

/** The grid the cards sit in: one on a phone, two on a tablet, three on a desktop (§19.3). */
const GRID = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5'

export async function generateMetadata(props: PageProps<'/[locale]/[store]/news'>): Promise<Metadata> {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return pageMetadata({ title: t('newsTitle'), description: t('newsLede'), canonical: '/news' })
}

interface ItemsProps {
  /** The reader's store, from the page's path (ADR 0048). */
  store: StoreFilter
}

/**
 * The items, which are the only part of this page that needs the catalogue.
 *
 * Its own component still, so the page reads as a shell and a body — but awaited rather than streamed: the
 * catalogue is a local file now, and a boundary over a three-millisecond read only costs the reader a skeleton
 * (ADR 0044).
 */
async function Items(props: ItemsProps) {
  const catalogue = hub()
  const [items, now] = await Promise.all([catalogue.news(PAGE_SIZE, props.store), catalogue.instant()])
  const t = await getTranslations('hub')
  const words = await getTranslations('source')
  const labels = await getTranslations('labels')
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
            item={toNewsView(format, item, { pinned: words('newsPinned'), now })}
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
                <Lockup
                  size={48}
                  listing={item.listing}
                  action={<GetButton target={appTarget(item.listing)} label={words('get')} />}
                  labelWords={labelWordsOf(labels)}
                  href={`/apps/${encodeURIComponent(item.listing.app.bundleId)}`}
                  revealLabel={notices('reveal')}
                />
              )
            }
          />
          {/* Beside the card rather than inside it: who published an item is the hub's context, and a source's
              own news page has no use for a byline naming itself. */}
          <IntentLink
            href={`/sources/${item.sourceSlug}`}
            className='self-start text-sm font-medium text-muted-foreground hover:text-foreground'
          >
            {item.sourceName}
          </IntentLink>
        </div>
      ))}
    </div>
  )
}

/** What the shell shows while the news is on its way: cards in the grid's own geometry. */

/**
 * The catalogue's news, across every source (§19.7).
 *
 * Whose news it shows is a decision this milestone took: the only news in the database is the news sources
 * publish, and AltShelf's own announcement post needs a store of its own, which arrives with milestone 8. Every
 * item here is a publisher's own words and passes through untranslated (§18.4).
 */
export default async function News(props: PageProps<'/[locale]/[store]/news'>) {
  const params = await props.params
  setRequestLocale(params.locale)
  const t = await getTranslations('hub')

  return (
    <HubChrome
      section='today'
      hero={
        <div className={cn('mx-auto max-w-(--measure)', PAGE_TITLE_INSET)}>
          <PageTitle title={t('newsTitle')} />
        </div>
      }
    >
      <div className='mx-auto flex max-w-(--measure) flex-col gap-6 px-(--gutter) py-6 lg:pt-4 lg:pb-8'>
        {await Items({ store: storeOf(params.store) })}
      </div>
      <JsonLd data={[breadcrumbs([{ name: t('newsTitle'), path: '/news' }])]} />
    </HubChrome>
  )
}
