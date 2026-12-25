import Image from 'next/image'
import type { Listing } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { cn } from '@altshelf/ui/lib/utils'
import { GetButton } from '@/components/storefront/get-flow'
import { Lockup } from '@/components/storefront/lockup'
import { cardScreenshots } from '@/lib/card-screenshots'
import { isOptimisableImage } from '@/lib/image-hosts'
import { appTarget } from '@/modules/storefront/get-links'

/**
 * One result on the Apps page under a query: `apps.apple.com`'s search card (spec §20.6, the search dump of
 * 2026-09-07).
 *
 * It is the card colour rounded at 28 on the medium shadow with 16 inside, and its row is the 48px lockup every page
 * uses. That row holds the card's one link, whose box is the card's: a mature icon's reveal control can then stand over
 * the link instead of inside it. Under the row, three of the phone's screenshots in thirds at 8 apart — the tablet's in
 * halves when those are all there are — and none at all for a sensitive app, whose icon is already behind a veil the
 * reader has to lift.
 */
interface SearchCardProps {
  listing: Listing
  href: string
  /** The word on its Get. */
  label: string
  /** What each label is called. */
  labelWords: Readonly<Record<Label, string>>
  revealLabel: string
  className?: string | undefined
}

/** 102 at 1440 in three columns, 159 in the tablet's one, 97 in the phone's: the search dump. */
const SHOT_SIZES = '(min-width: 1000px) 102px, (min-width: 484px) 159px, 97px'

export function SearchCard(props: SearchCardProps) {
  const app = props.listing.app
  const shots = app.sensitive === true ? [] : cardScreenshots(app.screenshots)
  const tablet = shots.length > 0 && shots.every((shot) => shot.device === 'ipad')

  return (
    <div data-slot='search-card' className={cn('relative rounded-3xl bg-card p-4 shadow-md', props.className)}>
      {/* `static`: the row's link stretches to the nearest positioned box, which is then the card. */}
      <Lockup
        listing={props.listing}
        size={48}
        action={<GetButton target={appTarget(props.listing)} label={props.label} />}
        href={props.href}
        labelWords={props.labelWords}
        revealLabel={props.revealLabel}
        className='static'
      />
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
                suppressHydrationWarning
                className='object-cover'
              />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
