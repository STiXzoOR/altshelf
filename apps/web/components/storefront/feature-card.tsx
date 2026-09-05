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
  /**
   * `card` is the Today card, three by four with the eyebrow in a tab. `hero` is the Apps tab's lead: one card the
   * width of the column, 1054 × 488 at 1440 with the eyebrow as small capitals over a 34px title and the lockup at
   * the row's 64px icon; below `lg` it keeps the card's three-by-four, as the phone's hero is nearly that.
   */
  layout?: 'card' | 'hero' | undefined
  className?: string | undefined
}

/** §19.3: the card is 11/12 of a phone, half a tablet and a third of a desktop's content column. */
const ART_SIZES = '(min-width: 64rem) 420px, (min-width: 40rem) 50vw, 92vw'

/** The hero is the column: 1054px at 1440, the viewport below. */
const HERO_ART_SIZES = '(min-width: 64rem) 1100px, 100vw'

export function FeatureCard(props: FeatureCardProps) {
  const app = props.listing.app
  const art = app.screenshots?.[0]
  const Heading = `h${props.level ?? 3}` as const
  const hero = props.layout === 'hero'

  const artwork =
    art === undefined ? null : (
      <Image
        data-slot='feature-card-art'
        src={art.url}
        alt=''
        fill
        sizes={hero ? HERO_ART_SIZES : ART_SIZES}
        unoptimized={!isOptimisableImage(art.url)}
        // A phone screenshot cropped to the hero's shape shows its top third, a status bar; the middle is the picture.
        className={cn(
          'object-cover object-top transition-[filter] duration-200 ease-out group-hover/feature:brightness-95 motion-reduce:transition-none',
          hero && 'lg:object-center'
        )}
      />
    )

  return (
    <Link
      data-slot='feature-card'
      data-stores={storesFor(props.listing.kinds).join(' ')}
      href={props.href}
      className={cn(
        // iOS scales a Today card down under a finger; apps.apple.com changes nothing but the cursor on hover.
        'group/feature block rounded-2xl transition-transform duration-200 ease-out outline-none focus-visible:ring-3 focus-visible:ring-ring/30 active:scale-95 motion-reduce:transition-none',
        props.className
      )}
    >
      <div
        data-slot='feature-card-ground'
        // The colour is set whether or not there is a screenshot: it is what shows while the artwork loads, and
        // what stays if it never does, so the card is never on the key colour by accident.
        style={tintStyle(app.tint)}
        // apps.apple.com rounds a Today card at 17px, which is `rounded-2xl` (18) and not the 22 of `3xl`.
        className={cn(
          'relative isolate aspect-3/4 overflow-hidden rounded-2xl bg-tint text-white shadow-sm dark:shadow-none',
          hero && 'sm:aspect-4/3 lg:aspect-13/6'
        )}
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

        {/* The App Store's tab is the card's own colour, solid, at 13px bold, rounded at 17 on its one free
            corner; the tint pair is already on the ground, so the tab takes it. The hero writes the same words as
            small capitals over the title instead, as the Apps tab's "Now available" is. */}
        {hero ? null : (
          <p
            data-slot='feature-card-eyebrow'
            className='absolute top-0 left-0 rounded-br-2xl bg-tint px-3 py-1.5 text-xs font-bold tracking-wide text-tint-foreground uppercase'
          >
            {props.eyebrow}
          </p>
        )}

        <div className='absolute inset-x-0 bottom-0 flex flex-col'>
          <div className='px-4 pb-3 sm:px-5 lg:px-6'>
            {hero ? (
              <p
                data-slot='feature-card-eyebrow'
                className='mb-1 text-xs font-semibold tracking-wide uppercase opacity-80'
              >
                {props.eyebrow}
              </p>
            ) : null}
            <Heading
              data-slot='feature-card-title'
              className={cn('text-2xl font-bold text-balance sm:text-3xl', hero && 'lg:text-4xl lg:tracking-tight')}
            >
              {app.name}
            </Heading>
            {app.subtitle === undefined ? null : (
              <p data-slot='feature-card-blurb' className='mt-1 line-clamp-2 text-sm opacity-90'>
                {app.subtitle}
              </p>
            )}
          </div>

          {/* The lockup on the material, at the App Store's own measure: a 40px icon, the name at 15, the line at
              12, the pill beside them. Ours were a size up on each and the row read as a second card. */}
          <div
            data-slot='feature-card-row'
            className={cn(
              'flex items-center gap-3 bg-black/15 px-4 py-3.5 backdrop-blur-xl sm:px-5',
              hero && 'gap-4 lg:px-6'
            )}
          >
            <AppIcon
              app={app}
              size='tile'
              className={cn('ring-white/20', hero ? 'size-16' : 'size-10')}
              {...(props.revealLabel === undefined ? {} : { revealLabel: props.revealLabel })}
            />
            {/* In the hero the pill follows the words, as apps.apple.com's does, and the corner is the dots'. */}
            <span data-slot='feature-card-row-words' className={cn('min-w-0 flex-1', hero && 'lg:flex-initial')}>
              <span data-slot='feature-card-row-name' className='block truncate text-sm font-semibold'>
                {app.name}
              </span>
              <span data-slot='feature-card-row-line' className='block truncate text-xs opacity-70'>
                {app.developer ?? app.subtitle}
              </span>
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
