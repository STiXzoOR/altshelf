import type * as React from 'react'
import Image from 'next/image'
import type { NewsItemView } from '@altshelf/constants/catalog'
import { cn } from '@altshelf/ui/lib/utils'
import { IntentLink } from '@/components/storefront/intent-link'
import { Sensitive } from '@/components/storefront/sensitive'
import { isOptimisableImage } from '@/lib/image-hosts'
import { tintStyle } from '@/lib/tint'

/**
 * One item of the news as a card (redesign, approved 2026-12-23): its picture at three to two, then who published it, its
 * title and two lines of its words on the card's own ground. No word lies on a picture, whose brightness nobody knows.
 *
 * The title is the card's link and covers it. It leads to the item's own page here, where the publisher's link is. What
 * lifts the blur on a mature picture stands beside that link and over it, because a button inside a link is invalid.
 */
interface NewsCardProps {
  item: NewsItemView
  href: string
  /** Who published it; on a source's own pages, where that is known, the day. */
  byline: string
  /** The source's icon, before its name. */
  bylineIcon?: React.ReactNode
  /** Where the title sits in the page's outline: a page that groups its cards under a heading of its own passes 3. */
  level?: 2 | 3
  /** What stands on the item's colour when the publisher sent no picture: an icon, in a box of 96. */
  icon?: React.ReactNode
  /** What lifts the blur. */
  revealLabel: string
  className?: string | undefined
}

/** A phone's width, half an iPad's, a third of a desktop's column. */
const IMAGE_SIZES = '(min-width: 1000px) 420px, (min-width: 740px) 50vw, 92vw'

export function NewsCard(props: NewsCardProps) {
  const item = props.item
  const Heading = `h${props.level ?? 2}` as const

  const picture =
    item.imageUrl === undefined ? null : (
      <Image
        data-slot='news-card-image'
        src={item.imageUrl}
        alt=''
        fill
        sizes={IMAGE_SIZES}
        unoptimized={!isOptimisableImage(item.imageUrl)}
        suppressHydrationWarning
        className='object-cover duration-500 ease-out group-hover/news:scale-103 data-broken:invisible motion-safe:transition-[scale]'
      />
    )

  return (
    <article
      data-slot='news-card'
      // `min-w-0`: a clamped line's minimum width is the whole line, and a grid's column grows to its item's minimum.
      className={cn(
        'group/news relative flex h-full min-w-0 flex-col overflow-hidden rounded-4xl bg-card text-card-foreground shadow-[0_4px_14px_oklch(0_0_0/0.07)] ring-1 ring-foreground/5 phone:rounded-3xl dark:shadow-[0_4px_14px_oklch(0_0_0/0.4)] dark:ring-foreground/9',
        'has-[[data-slot=news-card-link]:focus-visible]:ring-3 has-[[data-slot=news-card-link]:focus-visible]:ring-ring',
        props.className
      )}
    >
      <div
        data-slot='news-card-media'
        style={tintStyle(item.tint)}
        className='relative aspect-3/2 shrink-0 overflow-hidden bg-tint text-white [&_[data-slot=sensitive-content]]:size-full [&_[data-slot=sensitive-reveal]]:z-1'
      >
        {picture !== null && item.sensitive === true ? (
          <Sensitive revealLabel={props.revealLabel} className='absolute inset-0'>
            {picture}
          </Sensitive>
        ) : (
          picture
        )}
        {picture !== null || props.icon === undefined ? null : (
          <div data-slot='news-card-icon' className='absolute inset-0 grid place-items-center'>
            <div className='size-24'>{props.icon}</div>
          </div>
        )}
      </div>
      <div data-slot='news-card-words' className='grid gap-1 p-4 pb-5'>
        {props.byline === '' ? null : (
          <p
            data-slot='news-card-byline'
            className='flex min-w-0 items-center gap-2 text-callout text-muted-foreground'
          >
            {props.bylineIcon === undefined ? null : (
              <span className='size-4.5 shrink-0 [&_[data-slot=source-icon-fallback]]:text-caption'>
                {props.bylineIcon}
              </span>
            )}
            <span className='truncate'>{props.byline}</span>
          </p>
        )}
        <Heading
          data-slot='news-card-title'
          dir='auto'
          lang=''
          className='line-clamp-2 text-title-3 font-semibold break-words'
        >
          <IntentLink
            data-slot='news-card-link'
            href={props.href}
            className='outline-none after:absolute after:inset-0'
          >
            {item.title}
          </IntentLink>
        </Heading>
        {item.caption === undefined ? null : (
          <p
            data-slot='news-card-caption'
            dir='auto'
            lang=''
            className='line-clamp-2 text-callout break-words text-muted-foreground'
          >
            {item.caption}
          </p>
        )}
      </div>
    </article>
  )
}
