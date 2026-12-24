import { useTranslations } from 'next-intl'
import type { Listing, SourceView } from '@altshelf/constants/catalog'
import { EmptyState } from '@/components/storefront/empty-state'
import type { NewsItem } from '@/data/types'
import { NEWS_GRID, NewsTile } from '@/modules/hub/news-tile'

/**
 * A source's announcements, newest first, as the news of every source is listed: a card each, with the day where that
 * list names the source. The app an item names is resolved from the listings the page already read, never by a read per
 * item.
 */
interface NewsListProps {
  items: readonly NewsItem[]
  /** The source's listings, whose icon stands in for a picture on an item that names one of them. */
  listings: readonly Listing[]
  source: SourceView
  /** When the catalogue was last indexed, which says what is pinned. */
  now: Date | null
}

export function NewsList(props: NewsListProps) {
  const t = useTranslations('source')

  if (props.items.length === 0) {
    return <EmptyState title={t('newsEmptyTitle')} body={t('newsEmptyBody')} />
  }

  return (
    <div data-slot='news-grid' className={NEWS_GRID}>
      {props.items.map((item) => (
        <NewsTile
          key={item.id}
          item={item}
          source={props.source}
          listing={props.listings.find((entry) => entry.app.bundleId === item.bundleId)}
          own={{ now: props.now }}
        />
      ))}
    </div>
  )
}
