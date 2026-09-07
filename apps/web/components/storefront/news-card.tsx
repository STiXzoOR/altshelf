import type * as React from 'react'
import Image from 'next/image'
import type { NewsItemView } from '@altshelf/constants/catalog'
import { cn } from '@altshelf/ui/lib/utils'
import { isOptimisableImage } from '@/lib/image-hosts'
import { tintStyle } from '@/lib/tint'

/**
 * One item from a source's news feed, as `apps.apple.com`'s event card (spec §20.6).
 *
 * The date sits above the card in the key colour, as the App Store's "HAPPENING NOW" does. The card is white,
 * rounded at 17 on the small shadow. Its media is sixteen by nine on the item's colour through the tint pair
 * (ADR 0040) — a feed sends a `tintColor` with its news — with the artwork covering it where the publisher sent a
 * picture, shaded to the foot, and the words over that foot: the title at title-2 regular, the caption at callout
 * semibold on one line, as the App Store's event card sets them; the chin is 12px around a 48px lockup. The app the item is about, when it names one, sits in the chin under the media as an ordinary
 * `app-row` the page hands in: outside the link, because a card and a row are two destinations.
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
  /** The app the item is about, as an `app-row` the page has already built. Rendered in the chin. */
  app?: React.ReactNode
  /**
   * What stands on the tint when the publisher sent no picture: the named app's icon, else the source's, built by
   * the page (2026-09-07 — 78 of 599 items carried none, and a flat colour block was all a reader saw).
   */
  icon?: React.ReactNode
  className?: string | undefined
}

/** §20.6: a phone's width, half a tablet, a third of a desktop's column. */
const IMAGE_SIZES = '(min-width: 1000px) 420px, (min-width: 484px) 50vw, 92vw'

interface MediaProps {
  item: NewsItemView
  level?: 2 | 3
  icon?: React.ReactNode
}

function Media(props: MediaProps) {
  const item = props.item
  const Heading = `h${props.level ?? 2}` as const

  return (
    <div
      data-slot='news-card-media'
      style={tintStyle(item.tint)}
      className='relative isolate flex aspect-video flex-col justify-end overflow-hidden rounded-t-xl bg-tint text-white'
    >
      {item.imageUrl === undefined ? null : (
        <Image
          data-slot='news-card-image'
          src={item.imageUrl}
          alt=''
          fill
          sizes={IMAGE_SIZES}
          unoptimized={!isOptimisableImage(item.imageUrl)}
          className='object-cover'
        />
      )}
      {item.imageUrl !== undefined || props.icon === undefined ? null : (
        <div
          data-slot='news-card-icon'
          aria-hidden='true'
          className='absolute inset-0 flex items-center justify-center pb-10'
        >
          {props.icon}
        </div>
      )}
      {/* Three stops rather than a line to .6: a title on a light picture scored 4.24 and a caption 1.0 (2026-09-07). */}
      <span
        aria-hidden='true'
        data-slot='news-card-shade'
        className='absolute inset-0 bg-linear-to-b from-transparent from-20% via-black/50 via-60% to-black/80'
      />
      <div className='relative p-4'>
        <Heading data-slot='news-card-title' className='line-clamp-2 text-title-2 font-normal text-balance'>
          {item.title}
        </Heading>
        {item.caption === undefined ? null : (
          <p data-slot='news-card-caption' className='mt-0.5 line-clamp-1 text-callout font-semibold'>
            {item.caption}
          </p>
        )}
      </div>
    </div>
  )
}

export function NewsCard(props: NewsCardProps) {
  const item = props.item
  const level = props.level === undefined ? {} : { level: props.level }

  const icon = props.icon === undefined ? {} : { icon: props.icon }
  const media =
    item.url === undefined ? (
      <Media item={item} {...level} {...icon} />
    ) : (
      <a
        href={item.url}
        // A publisher's URL is a third party's: the tab it opens must not reach back through `window.opener`, nor
        // be told which page sent it.
        rel='noopener noreferrer'
        data-slot='news-card-link'
        className='block rounded-t-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30'
      >
        <Media item={item} {...level} {...icon} />
      </a>
    )

  // `min-w-0` on the root: a clamped line's minimum width is the whole line, and a grid column sizes to its item's
  // minimum, so a card in a grid cell would otherwise widen the column past a phone's edge.
  return (
    <article data-slot='news-card' className={cn('min-w-0', props.className)}>
      <p data-slot='news-card-date' className='mb-2 text-callout font-semibold text-primary uppercase'>
        {item.dateLabel}
      </p>
      <div data-slot='news-card-body' className='overflow-hidden rounded-xl bg-card shadow-sm'>
        {media}
        {props.app === undefined ? null : (
          <div data-slot='news-card-app' className='px-3 py-3'>
            {props.app}
          </div>
        )}
      </div>
    </article>
  )
}
