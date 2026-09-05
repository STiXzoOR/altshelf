import type * as React from 'react'
import Image from 'next/image'
import type { NewsItemView } from '@altshelf/constants/catalog'
import { Card, CardContent } from '@altshelf/ui/components/card'
import { cn } from '@altshelf/ui/lib/utils'
import { isOptimisableImage } from '@/lib/image-hosts'
import { tintStyle } from '@/lib/tint'

/**
 * One item from a source's news feed, as the App Store's story card (§19.6).
 *
 * The ground is the publisher's colour for the item through the tint pair (ADR 0040) — a feed sends a `tintColor`
 * with its news — and the key colour where it sent none. The card is one shape whatever is in it, as Apple's
 * story cards are: four by five, the artwork at three by two across its top, the date as the eyebrow and the words
 * at the foot, on the tint alone where the publisher sent no picture. A shelf of them is then one row of cards
 * rather than a tall one beside a short one. The app the item is about, when it names one, sits beneath the card
 * as an ordinary `app-row` the page hands in: outside the link, because a card and a row are two destinations.
 *
 * `dateLabel` arrives formatted. The component has no locale and must not guess one: §18.
 */
interface NewsCardProps {
  item: NewsItemView
  /**
   * Where the item's title sits in the page's outline.
   *
   * Both pages that render these put them directly under the page's own `h1`, so the default is `h2`; a page that
   * groups them under a section heading of its own passes `3`. Skipping a level is an axe failure, not a style.
   */
  level?: 2 | 3
  /** The app the item is about, as an `app-row` the page has already built. Rendered beneath the card. */
  app?: React.ReactNode
  className?: string | undefined
}

/** §19.3: a phone's shelf card, half a tablet, a third of a desktop. */
const IMAGE_SIZES = '(min-width: 64rem) 420px, (min-width: 40rem) 50vw, 92vw'

interface CardBodyProps {
  item: NewsItemView
  level?: 2 | 3
}

function CardBody(props: CardBodyProps) {
  const item = props.item
  const Heading = `h${props.level ?? 2}` as const

  return (
    <Card
      data-slot='news-card-body'
      style={tintStyle(item.tint)}
      className='aspect-4/5 gap-0 rounded-3xl bg-tint py-0 text-tint-foreground shadow-sm ring-0 dark:shadow-none'
    >
      {item.imageUrl === undefined ? null : (
        <Image
          data-slot='news-card-image'
          src={item.imageUrl}
          alt=''
          width={960}
          height={640}
          sizes={IMAGE_SIZES}
          unoptimized={!isOptimisableImage(item.imageUrl)}
          className='aspect-3/2 w-full shrink-0 rounded-t-3xl object-cover'
        />
      )}
      <CardContent className='flex min-h-0 flex-1 flex-col justify-end px-5 py-5'>
        <p data-slot='news-card-date' className='text-xs font-semibold tracking-wide uppercase'>
          {item.dateLabel}
        </p>
        <Heading data-slot='news-card-title' className='mt-1 line-clamp-3 text-xl font-bold text-balance'>
          {item.title}
        </Heading>
        {item.caption === undefined ? null : (
          <p data-slot='news-card-caption' className='mt-1 line-clamp-2 text-sm'>
            {item.caption}
          </p>
        )}
      </CardContent>
    </Card>
  )
}

export function NewsCard(props: NewsCardProps) {
  const item = props.item
  const level = props.level === undefined ? {} : { level: props.level }

  // `min-w-0` on every root: a clamped line's minimum width is the whole line, and a grid column sizes to its
  // item's minimum, so a card in a grid cell would otherwise widen the column past a phone's edge.
  const card =
    item.url === undefined ? (
      <div data-slot='news-card' className={cn('min-w-0', props.className)}>
        <CardBody item={item} {...level} />
      </div>
    ) : (
      <a
        data-slot='news-card'
        href={item.url}
        // A publisher's URL is a third party's: the tab it opens must not reach back through `window.opener`, nor
        // be told which page sent it.
        rel='noopener noreferrer'
        className={cn(
          'block min-w-0 rounded-3xl transition-opacity duration-200 ease-out outline-none hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/30 active:opacity-70 motion-reduce:transition-none',
          props.className
        )}
      >
        <CardBody item={item} {...level} />
      </a>
    )

  if (props.app === undefined) {
    return card
  }

  return (
    <div data-slot='news-card-with-app' className='flex min-w-0 flex-col gap-2'>
      {card}
      <div data-slot='news-card-app'>{props.app}</div>
    </div>
  )
}
