import { useFormatter, useTranslations } from 'next-intl'
import type { Listing, SourceView } from '@altshelf/constants/catalog'
import { AppIcon } from '@/components/storefront/app-icon'
import { NewsCard } from '@/components/storefront/news-card'
import { SourceIcon } from '@/components/storefront/source-icon'
import type { NewsItem } from '@/data/types'
import { storyHref, toNewsView } from '@/modules/hub/news-view'

/** A shelf of them: most of a phone's width, so that the next one shows, two on an iPad and three on a desktop. */
export const NEWS_COLUMNS = 'phone:[grid-auto-columns:min(78vw,320px)] tablet:shelf-cols-2 desktop:shelf-cols-3'

/** The grid of a page of news: one column on a phone, two on an iPad and three on a desktop. */
export const NEWS_GRID = 'grid grid-cols-1 gap-5 tablet:grid-cols-2 desktop:grid-cols-3'

/**
 * One item as a card, for every page that shows one: its words, the icon that stands in for a picture, and where it
 * leads. Among other sources' news the card names its source; on a source's own pages it says the day instead.
 */
interface NewsTileProps {
  item: NewsItem
  source: SourceView
  /** The app the item names, when the page has it. */
  listing?: Listing | undefined
  /** On a source's own page: when the catalogue was last indexed, which says what is pinned. */
  own?: { now: Date | null } | undefined
  level?: 2 | 3
}

export function NewsTile(props: NewsTileProps) {
  const t = useTranslations('source')
  const notices = useTranslations('notices')
  const format = useFormatter()
  const view = toNewsView(format, props.item, { pinned: t('newsPinned'), now: props.own?.now ?? null })
  const isOwn = props.own !== undefined
  // Its icons may be what the blur is there to hide, and a card has no room to ask for each.
  const isSensitive = props.item.sensitive === true

  const icon = isSensitive ? undefined : props.listing === undefined ? (
    <SourceIcon source={props.source} size='hero' />
  ) : (
    <AppIcon app={props.listing.app} size='hero' revealLabel={notices('reveal')} />
  )

  return (
    <NewsCard
      item={view}
      href={storyHref(props.source.slug, props.item.id)}
      byline={isOwn ? view.dateLabel : props.source.name}
      bylineIcon={isOwn || isSensitive ? undefined : <SourceIcon source={props.source} />}
      icon={icon}
      revealLabel={notices('reveal')}
      {...(props.level === undefined ? {} : { level: props.level })}
    />
  )
}
