import type { NewsItemView } from '@altshelf/constants/catalog'
import { EmptyState } from '@/components/storefront/empty-state'
import { NewsCard } from '@/components/storefront/news-card'
import type { NewsItem } from '@/data/types'
import { formatDate } from '@/modules/shell/locale'
import { EMPTY } from '@/modules/storefront/copy'

/**
 * A source's announcements.
 *
 * The date arrives as an instant and leaves as words here, because this is the layer that knows the locale and the
 * card is not — `docs/patterns/localisation.md`. An item the feed gave no date keeps an empty label rather than
 * inventing today's.
 */
interface NewsListProps {
  items: readonly NewsItem[]
}

const toView = (item: NewsItem): NewsItemView => ({
  id: item.id,
  title: item.title,
  ...(item.caption === undefined ? {} : { caption: item.caption }),
  dateLabel: item.date === undefined ? '' : formatDate(item.date),
  ...(item.url === undefined ? {} : { url: item.url }),
  ...(item.imageUrl === undefined ? {} : { imageUrl: item.imageUrl }),
  ...(item.bundleId === undefined ? {} : { bundleId: item.bundleId })
})

export function NewsList(props: NewsListProps) {
  if (props.items.length === 0) {
    return <EmptyState title={EMPTY.newsTitle} body={EMPTY.newsBody} />
  }

  return (
    <div data-slot='news-list' className='grid gap-4 lg:grid-cols-2'>
      {props.items.map((item) => (
        <NewsCard key={item.id} item={toView(item)} />
      ))}
    </div>
  )
}
