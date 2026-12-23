import Image from 'next/image'
import type { Listing } from '@altshelf/constants/catalog'
import { buttonVariants } from '@altshelf/ui/components/button'
import { cn } from '@altshelf/ui/lib/utils'
import { AppIcon } from '@/components/storefront/app-icon'
import { IntentLink } from '@/components/storefront/intent-link'
import { cardScreenshots } from '@/lib/card-screenshots'
import { isOptimisableImage } from '@/lib/image-hosts'

/**
 * One result on the Apps page under a query: `apps.apple.com`'s search card (spec §20.6, the search dump of
 * 2026-09-07).
 *
 * The whole card is the link. It is the card colour rounded at 28 on the medium shadow with 16 inside; the row is
 * the 48px icon, the name at headline bold over the line under it, and the View pill at the end, which is a span
 * because a link holds no button. Under the row, three of the phone's screenshots in thirds at 8 apart — the
 * tablet's in halves when those are all there are — and none at all for a sensitive app, whose icon is already
 * behind a veil the reader has to lift.
 */
interface SearchCardProps {
  listing: Listing
  href: string
  /** The pill's word: View, because the card opens a page rather than installing anything. */
  label: string
  revealLabel: string
  className?: string | undefined
}

/** 102 at 1440 in three columns, 159 in the tablet's one, 97 in the phone's: the search dump. */
const SHOT_SIZES = '(min-width: 1000px) 102px, (min-width: 484px) 159px, 97px'

export function SearchCard(props: SearchCardProps) {
  const app = props.listing.app
  const line = app.subtitle ?? app.developer
  const shots = app.sensitive === true ? [] : cardScreenshots(app.screenshots)
  const tablet = shots.length > 0 && shots.every((shot) => shot.device === 'ipad')

  return (
    <IntentLink
      href={props.href}
      data-slot='search-card'
      className={cn(
        'block rounded-3xl bg-card p-4 shadow-md outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
        props.className
      )}
    >
      <div data-slot='search-card-row' className='flex items-center gap-2'>
        <AppIcon app={app} size='card' revealLabel={props.revealLabel} />
        <div className='min-w-0 flex-1'>
          <p data-slot='search-card-name' className='truncate text-headline font-bold'>
            {app.name}
          </p>
          {line === undefined ? null : (
            <p data-slot='search-card-line' className='truncate text-body text-muted-foreground'>
              {line}
            </p>
          )}
        </div>
        <span data-slot='search-card-action' className={cn(buttonVariants({ variant: 'pill', size: 'pill' }))}>
          {props.label}
        </span>
      </div>
      {shots.length === 0 ? null : (
        <div data-slot='search-card-shots' className={cn('mt-4 grid gap-2', tablet ? 'grid-cols-2' : 'grid-cols-3')}>
          {shots.map((shot) => (
            <div
              key={shot.url}
              data-slot='search-card-shot'
              className={cn(
                // `deferred-images` marks a picture that failed `data-broken`; the frame goes with it, as the App Store
                // shows no empty frame.
                'relative overflow-hidden rounded-md bg-muted ring-1 ring-foreground/10 ring-inset has-[[data-broken]]:hidden',
                tablet ? 'aspect-[3/4]' : 'aspect-[9/19.5]'
              )}
            >
              <Image
                src={shot.url}
                alt=''
                fill
                sizes={SHOT_SIZES}
                unoptimized={!isOptimisableImage(shot.url)}
                className='object-cover'
              />
            </div>
          ))}
        </div>
      )}
    </IntentLink>
  )
}
