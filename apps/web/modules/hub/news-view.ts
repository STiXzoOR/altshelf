import type { NewsItemView } from '@altshelf/constants/catalog'
import type { NewsItem } from '@/data/types'
import type { Formatter } from '@/i18n/size'

/**
 * A stored news item as a card shows it: the date already worded by the page that knows the locale (§18), every
 * optional field left off rather than set to `undefined`, because `exactOptionalPropertyTypes` tells the two apart.
 */
export const toNewsView = (format: Formatter, item: NewsItem): NewsItemView => ({
  id: item.id,
  title: item.title,
  ...(item.caption === undefined ? {} : { caption: item.caption }),
  dateLabel: item.date === undefined ? '' : format.dateTime(new Date(item.date), 'short'),
  ...(item.url === undefined ? {} : { url: item.url }),
  ...(item.imageUrl === undefined ? {} : { imageUrl: item.imageUrl }),
  ...(item.bundleId === undefined ? {} : { bundleId: item.bundleId }),
  ...(item.tint === undefined ? {} : { tint: item.tint })
})
