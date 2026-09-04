import { useFormatter, useTranslations } from 'next-intl'
import type { NewsItemView } from '@altshelf/constants/catalog'
import { EmptyState } from '@/components/storefront/empty-state'
import { NewsCard } from '@/components/storefront/news-card'
import type { NewsItem } from '@/data/types'
import type { Formatter } from '@/i18n/size'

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

const toView = (format: Formatter, item: NewsItem): NewsItemView => ({
  id: item.id,
  title: item.title,
  ...(item.caption === undefined ? {} : { caption: item.caption }),
  dateLabel: item.date === undefined ? '' : format.dateTime(new Date(item.date), 'short'),
  ...(item.url === undefined ? {} : { url: item.url }),
  ...(item.imageUrl === undefined ? {} : { imageUrl: item.imageUrl }),
  ...(item.bundleId === undefined ? {} : { bundleId: item.bundleId })
})

export function NewsList(props: NewsListProps) {
  const t = useTranslations('source')
  const format = useFormatter()

  if (props.items.length === 0) {
    return <EmptyState title={t('newsEmptyTitle')} body={t('newsEmptyBody')} />
  }

  return (
    <div data-slot='news-list' className='grid gap-4 lg:grid-cols-2'>
      {props.items.map((item) => (
        <NewsCard key={item.id} item={toView(format, item)} />
      ))}
    </div>
  )
}
