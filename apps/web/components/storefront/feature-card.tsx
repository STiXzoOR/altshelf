import Image from 'next/image'
import type { Listing } from '@altshelf/constants/catalog'
import { storesFor } from '@altshelf/constants/stores'
import { buttonVariants } from '@altshelf/ui/components/button'
import { cn } from '@altshelf/ui/lib/utils'
import { AppIcon } from '@/components/storefront/app-icon'
import { Sensitive } from '@/components/storefront/sensitive'
import { Link } from '@/i18n/navigation'
import { isOptimisableImage } from '@/lib/image-hosts'
import { tintStyle } from '@/lib/tint'

/**
 * The Today card (§19.6): a publisher's screenshot at three by four, the eyebrow in a tab at the corner, the title
 * over the art, and the app's own lockup on a material across the bottom.
 *
 * The whole card is one link, so the lockup is words rather than a second control and the View label is a `span`
 * carrying `buttonVariants`. A card with two destinations reads to a screen reader as two unrelated links and to
 * a pointer as a target that changes meaning halfway down.
 *
 * Without a screenshot the ground is the publisher's colour through the tint pair (ADR 0040) and the icon sits large
 * on it — the App Store's own fallback for an app with no story art. The title and lockup are white over a shade
 * to black, because text over an arbitrary screenshot has no contrast anyone can predict; `tintPair` has already
 * made the bare ground dark enough for white.
 */
interface FeatureCardProps {
  listing: Listing
  /** The tab in the corner — the app's category, in the caller's words. */
  eyebrow: string
  /** The action's words. It is a label, not a control: the card is the link. */
  actionLabel: string
  href: string
  /** The heading level the card's title sits at in the page's outline. */
  level?: 2 | 3 | 4
  /** What lifts the blur on artwork from a flagged source. An English default lives beside `AppIcon`. */
  revealLabel?: string | undefined
  className?: string | undefined
}

/** §19.3: the card is 11/12 of a phone, half a tablet and a third of a desktop's content column. */
const ART_SIZES = '(min-width: 64rem) 420px, (min-width: 40rem) 50vw, 92vw'

export function FeatureCard(props: FeatureCardProps) {
  const app = props.listing.app
  const art = app.screenshots?.[0]
  const Heading = `h${props.level ?? 3}` as const

  const artwork =
    art === undefined ? null : (
      <Image
        data-slot='feature-card-art'
        src={art.url}
        alt=''
        fill
        sizes={ART_SIZES}
        unoptimized={!isOptimisableImage(art.url)}
        className='object-cover object-top transition-[filter] duration-200 ease-out group-hover/feature:brightness-95 motion-reduce:transition-none'
      />
    )

  return (
    <Link
      data-slot='feature-card'
      data-stores={storesFor(props.listing.kinds).join(' ')}
      href={props.href}
      className={cn(
        'group/feature block rounded-3xl transition-opacity duration-200 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/30 active:opacity-70 motion-reduce:transition-none',
        props.className
      )}
    >
      <div
        data-slot='feature-card-ground'
        // The colour is set whether or not there is a screenshot: it is what shows while the artwork loads, and
        // what stays if it never does, so the card is never on the key colour by accident.
        style={tintStyle(app.tint)}
        className='relative isolate aspect-3/4 overflow-hidden rounded-3xl bg-tint text-white shadow-sm transition-shadow duration-200 ease-out group-hover/feature:shadow-md motion-reduce:transition-none dark:shadow-none'
      >
        {artwork === null ? (
          <span className='grid size-full place-items-center pb-20'>
            <AppIcon
              app={app}
              size='hero'
              {...(props.revealLabel === undefined ? {} : { revealLabel: props.revealLabel })}
            />
          </span>
        ) : app.sensitive === true ? (
          <Sensitive revealLabel={props.revealLabel ?? 'Show this artwork'} labelled className='absolute inset-0'>
            {artwork}
          </Sensitive>
        ) : (
          artwork
        )}

        {/* The shade under the words, over any artwork. Text over a publisher's screenshot has no contrast anyone
            can predict, so the bottom half is darkened enough that white reads over anything. */}
        <span
          aria-hidden='true'
          data-slot='feature-card-scrim'
          className='absolute inset-0 bg-linear-to-t from-black/80 via-black/30 to-transparent'
        />

        <p
          data-slot='feature-card-eyebrow'
          className='absolute top-0 left-0 rounded-br-2xl bg-black/25 px-3 py-1.5 text-xs font-semibold tracking-wide uppercase backdrop-blur-xl'
        >
          {props.eyebrow}
        </p>

        <div className='absolute inset-x-0 bottom-0 flex flex-col'>
          <div className='px-4 pb-3 sm:px-5'>
            <Heading data-slot='feature-card-title' className='text-2xl font-bold text-balance sm:text-3xl'>
              {app.name}
            </Heading>
            {app.subtitle === undefined ? null : (
              <p data-slot='feature-card-blurb' className='mt-1 line-clamp-2 text-sm opacity-90'>
                {app.subtitle}
              </p>
            )}
          </div>

          <div
            data-slot='feature-card-row'
            className='flex items-center gap-3 bg-black/15 px-4 py-3 backdrop-blur-xl sm:px-5'
          >
            <AppIcon
              app={app}
              size='tile'
              className='size-12 ring-white/20'
              {...(props.revealLabel === undefined ? {} : { revealLabel: props.revealLabel })}
            />
            <span className='min-w-0 flex-1'>
              <span className='block truncate text-base font-semibold'>{app.name}</span>
              <span className='block truncate text-sm opacity-70'>{app.developer ?? app.subtitle}</span>
            </span>
            <span data-slot='feature-card-action' className={buttonVariants({ variant: 'glass', size: 'sm' })}>
              {props.actionLabel}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
