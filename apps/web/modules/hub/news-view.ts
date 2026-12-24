import type { NewsItemView, SourceView } from '@altshelf/constants/catalog'
import type { NewsItem } from '@/data/types'
import type { Formatter } from '@/i18n/size'

interface NewsViewLabels {
  /** The eyebrow for a pinned item, in the reader's words: "Pinned". */
  pinned: string
  /** When the catalogue was last indexed, from the page's repository; `null` before the first run, and nothing is pinned. */
  now: Date | null
}

/**
 * A stored news item as a card shows it: the date already worded by the page that knows the locale (§18), every
 * optional field left off rather than set to `undefined`, because `exactOptionalPropertyTypes` tells the two apart.
 *
 * An item its feed dates after that is pinned (CONTEXT.md, 2026-09-07): SideStore holds two notices at the top with
 * dates in 2050, and the eyebrow says so rather than showing the date.
 */
export const toNewsView = (format: Formatter, item: NewsItem, labels: NewsViewLabels): NewsItemView => {
  const date = item.date === undefined ? undefined : new Date(item.date)
  const pinned = date !== undefined && labels.now !== null && date.getTime() > labels.now.getTime()

  return {
    id: item.id,
    title: item.title,
    ...(item.caption === undefined ? {} : { caption: item.caption }),
    dateLabel: date === undefined ? '' : pinned ? labels.pinned : format.dateTime(date, 'short'),
    pinned,
    ...(item.url === undefined ? {} : { url: item.url }),
    ...(item.imageUrl === undefined ? {} : { imageUrl: item.imageUrl }),
    ...(item.bundleId === undefined ? {} : { bundleId: item.bundleId }),
    ...(item.tint === undefined ? {} : { tint: item.tint }),
    ...(item.sensitive === true ? { sensitive: true } : {})
  }
}

/** A source as the news draws it: a mature one by its initial, whose icon has no blur to lift (as in Get's panel). */
export const calmSource = (source: SourceView): SourceView =>
  source.sensitive === true ? { ...source, iconHealthy: false } : source

/** Whether two items are one story, which mirrors repeat with its title and its date (redesign §7.6). */
export const isSameStory = (one: NewsItem, other: NewsItem): boolean =>
  one.title === other.title && one.date === other.date

/** Where an item's own page is. Its identifier is whatever the feed wrote, so it is escaped. */
export const storyHref = (slug: string, id: string): string => `/news/${slug}/${encodeURIComponent(id)}`
