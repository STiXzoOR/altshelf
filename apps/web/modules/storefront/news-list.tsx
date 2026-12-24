import { useFormatter, useTranslations } from 'next-intl'
import type { Listing, SourceView } from '@altshelf/constants/catalog'
import { AppIcon } from '@/components/storefront/app-icon'
import { EmptyState } from '@/components/storefront/empty-state'
import { GetButton } from '@/components/storefront/get-flow'
import { Lockup } from '@/components/storefront/lockup'
import { NewsCard } from '@/components/storefront/news-card'
import { SourceIcon } from '@/components/storefront/source-icon'
import type { NewsItem } from '@/data/types'
import { toNewsView } from '@/modules/hub/news-view'
import { labelWordsOf } from '@/modules/shell/labels'
import { appTarget } from '@/modules/storefront/get-links'

/**
 * A source's announcements (§19.7): a grid of cards on the publisher's colour, each with the lockup of the app it
 * names beneath it, when the source lists that app.
 *
 * The date arrives as an instant and leaves as words here, because this is the layer that knows the locale and the
 * card is not — `docs/patterns/localisation.md`. An item the feed gave no date keeps an empty label rather than
 * inventing today's. The app is resolved from the listings the page already read, never by a read per item.
 */
interface NewsListProps {
  items: readonly NewsItem[]
  /** The source's listings, so an item naming an app gets its lockup. */
  listings: readonly Listing[]
  /** The source, whose icon stands on a card without a picture that names no app (2026-09-07). */
  source: SourceView
  /** Where a lockup goes: the bundle id is encoded and appended. */
  hrefBase: string
  /** When the catalogue was last indexed, which says what is pinned. */
  now: Date | null
}

export function NewsList(props: NewsListProps) {
  const t = useTranslations('source')
  const labels = useTranslations('labels')
  const notices = useTranslations('notices')
  const format = useFormatter()

  if (props.items.length === 0) {
    return <EmptyState title={t('newsEmptyTitle')} body={t('newsEmptyBody')} />
  }

  const labelWords = labelWordsOf(labels)

  return (
    <div data-slot='news-list' className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5'>
      {props.items.map((item) => {
        const listing = props.listings.find((entry) => entry.app.bundleId === item.bundleId)
        return (
          <NewsCard
            key={item.id}
            item={toNewsView(format, item, { pinned: t('newsPinned'), now: props.now })}
            icon={
              item.imageUrl !== undefined ? undefined : listing === undefined ? (
                <SourceIcon source={props.source} size='hero' />
              ) : (
                <AppIcon app={listing.app} size='hero' revealLabel={notices('reveal')} />
              )
            }
            app={
              listing === undefined ? undefined : (
                <Lockup
                  listing={listing}
                  size={48}
                  action={<GetButton target={appTarget(listing, props.source.slug)} label={t('get')} />}
                  labelWords={labelWords}
                  href={`${props.hrefBase}/${encodeURIComponent(listing.app.bundleId)}`}
                  revealLabel={notices('reveal')}
                />
              )
            }
          />
        )
      })}
    </div>
  )
}
