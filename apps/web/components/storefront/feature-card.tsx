import Image from 'next/image'
import type { Listing } from '@altshelf/constants/catalog'
import { storesFor } from '@altshelf/constants/stores'
import { AspectRatio } from '@altshelf/ui/components/aspect-ratio'
import { buttonVariants } from '@altshelf/ui/components/button'
import { Card } from '@altshelf/ui/components/card'
import { cn } from '@altshelf/ui/lib/utils'
import { AppIcon } from '@/components/storefront/app-icon'
import { Link } from '@/i18n/navigation'
import { isOptimisableImage } from '@/lib/image-hosts'

/**
 * The Today card: a publisher's screenshot with the app's own row across the bottom.
 *
 * The whole card is one link, so the row at the bottom is a lockup rather than a second control and the Get label
 * is a `span` carrying `buttonVariants`. A card with two destinations reads to a screen reader as two unrelated
 * links and to a pointer as a target that changes meaning halfway down.
 *
 * The scrim is a gradient rather than a mask. Text over an arbitrary publisher screenshot has no contrast anyone
 * can predict, so the bottom two thirds are darkened enough that white is legible over any artwork.
 */
interface FeatureCardProps {
  listing: Listing
  /** The small line above the title — the app's category, in the caller's words. */
  eyebrow: string
  /** The action's words. It is a label, not a control: the card is the link. */
  actionLabel: string
  href: string
  /** The heading level the card's title sits at in the page's outline. */
  level?: 2 | 3 | 4
  className?: string | undefined
}

const ART_SIZES = '(min-width: 64rem) 420px, 88vw'

export function FeatureCard(props: FeatureCardProps) {
  const app = props.listing.app
  const art = app.screenshots?.[0]
  const Heading = `h${props.level ?? 3}` as const

  return (
    <Link
      data-slot='feature-card'
      data-stores={storesFor(props.listing.kinds).join(' ')}
      href={props.href}
      className={cn('block rounded-4xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30', props.className)}
    >
      <Card className='h-full gap-0 py-0 ring-0'>
        <AspectRatio ratio={3 / 4}>
          {art === undefined ? (
            <span className='grid size-full place-items-center'>
              <AppIcon app={app} size='hero' />
            </span>
          ) : (
            <Image
              data-slot='feature-card-art'
              src={art.url}
              alt=''
              fill
              sizes={ART_SIZES}
              unoptimized={!isOptimisableImage(art.url)}
              className='object-cover'
            />
          )}

          <span
            aria-hidden='true'
            data-slot='feature-card-scrim'
            className='absolute inset-0 bg-linear-to-t from-black/85 via-black/45 to-transparent'
          />

          <div className='absolute inset-x-0 bottom-0 flex flex-col gap-4 p-5 text-white'>
            <div>
              <p data-slot='feature-card-eyebrow' className='text-xs font-semibold uppercase opacity-80'>
                {props.eyebrow}
              </p>
              <Heading data-slot='feature-card-title' className='mt-1 text-2xl font-bold text-balance'>
                {app.name}
              </Heading>
              {app.subtitle === undefined ? null : (
                <p data-slot='feature-card-blurb' className='mt-1 line-clamp-2 text-sm opacity-90'>
                  {app.subtitle}
                </p>
              )}
            </div>

            <div data-slot='feature-card-row' className='flex items-center gap-3'>
              <AppIcon app={app} size='card' />
              <span className='min-w-0 flex-1'>
                <span className='block truncate text-base font-semibold'>{app.name}</span>
                <span className='block truncate text-sm opacity-70'>{app.developer}</span>
              </span>
              <span className={cn(buttonVariants({ size: 'sm' }), 'bg-white/25 text-white uppercase backdrop-blur-sm')}>
                {props.actionLabel}
              </span>
            </div>
          </div>
        </AspectRatio>
      </Card>
    </Link>
  )
}
