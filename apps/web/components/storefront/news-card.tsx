import Image from 'next/image'
import type { NewsItemView } from '@altshelf/constants/catalog'
import { Card, CardContent } from '@altshelf/ui/components/card'
import { cn } from '@altshelf/ui/lib/utils'
import { isOptimisableImage } from '@/lib/image-hosts'

/**
 * One item from a source's news feed.
 *
 * It is a `Card`, which already knows what to do with artwork as its first child — the top corners round and the
 * padding above it disappears. The ground is the key colour rather than a per-item tint: publishers send a colour
 * with their news and this used to paint it, and ADR 0036 removed that, so the contrast of the words is decided
 * once by the theme instead of per publisher.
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
  className?: string | undefined
}

const IMAGE_SIZES = '(min-width: 64rem) 480px, 92vw'

interface CardBodyProps {
  item: NewsItemView
  level?: 2 | 3
}

function CardBody(props: CardBodyProps) {
  const item = props.item
  const Heading = `h${props.level ?? 2}` as const

  return (
    <Card className='h-full gap-0 bg-primary py-0 text-primary-foreground ring-0'>
      {item.imageUrl === undefined ? null : (
        <Image
          data-slot='news-card-image'
          src={item.imageUrl}
          alt=''
          width={960}
          height={640}
          sizes={IMAGE_SIZES}
          unoptimized={!isOptimisableImage(item.imageUrl)}
          className='aspect-3/2 w-full object-cover'
        />
      )}
      <CardContent className='flex min-h-36 flex-col justify-end py-5 lg:min-h-44'>
        <p data-slot='news-card-date' className='text-xs font-semibold uppercase'>
          {item.dateLabel}
        </p>
        <Heading data-slot='news-card-title' className='mt-1 text-xl font-bold text-balance'>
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

  if (item.url === undefined) {
    return (
      <div data-slot='news-card' className={props.className}>
        <CardBody item={item} {...(props.level === undefined ? {} : { level: props.level })} />
      </div>
    )
  }

  return (
    <a
      data-slot='news-card'
      href={item.url}
      // A publisher's URL is a third party's: the tab it opens must not reach back through `window.opener`, nor
      // be told which page sent it.
      rel='noopener noreferrer'
      className={cn(
        'block rounded-4xl transition-opacity outline-none hover:opacity-90 focus-visible:ring-3 focus-visible:ring-ring/30',
        props.className
      )}
    >
      <CardBody item={item} {...(props.level === undefined ? {} : { level: props.level })} />
    </a>
  )
}
