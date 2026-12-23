import Image from 'next/image'
import type { Listing } from '@altshelf/constants/catalog'
import { buttonVariants } from '@altshelf/ui/components/button'
import { cn } from '@altshelf/ui/lib/utils'
import { AppIcon } from '@/components/storefront/app-icon'
import { IntentLink } from '@/components/storefront/intent-link'
import { Sensitive } from '@/components/storefront/sensitive'
import { isOptimisableImage } from '@/lib/image-hosts'
import { tintStyle } from '@/lib/tint'

/**
 * `apps.apple.com`'s `.today-card` (spec §20.6): a publisher's screenshot at three by four on the publisher's
 * colour, the eyebrow and the title over the artwork's foot, and the app's lockup in an 80px chin.
 *
 * The anatomy is the App Store's, layer for layer. The artwork covers the card; the protection layer frosts its
 * foot on the card material so words read over any picture; the words sit in a 16px gutter — the eyebrow at
 * callout semibold and 56 % white, the title at the header role, the description at body; the chin is a fifth
 * of black holding a 48px icon, the name at title-3 semibold, the line at callout, and a glass View pill. Under a
 * hover-capable pointer a soft-light scrim at 30 % fades in over the whole card; nothing scales and nothing lifts.
 *
 * The whole card is one link, so the lockup is words rather than a second control and the View label is a `span`
 * carrying `buttonVariants`. A card with two destinations reads to a screen reader as two unrelated links and to
 * a pointer as a target that changes meaning halfway down.
 *
 * Without a screenshot the ground is the publisher's colour through the tint pair (ADR 0040) and the icon sits large
 * on it — the App Store's own fallback for an app with no story art. Every word is white: `tintPair` has already
 * made the ground dark enough, which is the App Store's `dark` card rather than its `white` one.
 *
 * The Apps page's lead is not this card: the expanded-media card is `hero-card`, whose layers are different.
 */
interface FeatureCardProps {
  listing: Listing
  /** The line over the title — the app's category, in the caller's words. */
  eyebrow: string
  /** The action's words. It is a label, not a control: the card is the link. */
  actionLabel: string
  href: string
  /** The heading level the card's title sits at in the page's outline. */
  level?: 2 | 3 | 4
  /** What lifts the blur on artwork from a flagged source. An English default lives beside `AppIcon`. */
  revealLabel?: string | undefined
  /** The stretched card of a Today row from `xl`: it fills the row's height rather than keeping three by four. */
  stretch?: boolean | undefined
  className?: string | undefined
}

/** §20.6: the card is the phone's width, half a tablet, a third of a desktop's content column. */
const ART_SIZES = '(min-width: 1000px) 420px, (min-width: 484px) 50vw, 92vw'

/**
 * `.hover-wrapper:after`: rgba(51,51,51,.3) in soft-light, 210ms ease-out in and 100ms ease-in out. Tailwind's
 * `hover:` is already `@media (hover: hover)`, which is the App Store's own guard.
 */
const HOVER_SCRIM =
  'after:pointer-events-none after:absolute after:inset-0 after:z-10 after:rounded-[inherit] after:bg-[rgb(51_51_51/0.3)] after:opacity-0 after:mix-blend-soft-light after:transition-opacity after:duration-100 after:ease-in hover:after:opacity-100 hover:after:duration-200 hover:after:ease-out motion-reduce:after:transition-none'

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
        // A phone screenshot cropped to the card's shape shows its top third, a status bar; the middle is the picture.
        className='object-cover object-top'
      />
    )

  return (
    <IntentLink
      data-slot='feature-card'
      href={props.href}
      className={cn(
        'group/feature block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
        props.stretch === true && 'xl:h-full',
        props.className
      )}
    >
      <div
        data-slot='feature-card-ground'
        // The colour is set whether or not there is a screenshot: it is what shows while the artwork loads, and
        // what stays if it never does, so the card is never on the key colour by accident.
        style={tintStyle(app.tint)}
        className={cn(
          'relative isolate aspect-3/4 max-h-150 overflow-hidden rounded-xl bg-tint text-white/92 shadow-sm',
          HOVER_SCRIM,
          props.stretch === true && 'xl:aspect-auto xl:h-full xl:max-h-none'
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

        <div data-slot='feature-card-foot' className='absolute inset-x-0 bottom-0 flex flex-col'>
          {/* `.protection-layer`: 18 % black frosted on the card material, from 60px above the words to the foot. */}
          <span
            aria-hidden='true'
            data-slot='feature-card-protection'
            className='pointer-events-none absolute inset-x-0 -top-15 bottom-0 bg-black/18 backdrop-material-card'
          />
          <div data-slot='feature-card-words' className='relative px-4 pb-4'>
            <p data-slot='feature-card-eyebrow' className='text-callout font-semibold text-white/56 uppercase'>
              {props.eyebrow}
            </p>
            <Heading data-slot='feature-card-title' className='mt-1 text-header font-bold text-balance'>
              {app.name}
            </Heading>
            {app.subtitle === undefined ? null : (
              <p data-slot='feature-card-blurb' className='line-clamp-2 pt-2 text-body text-white/56'>
                {app.subtitle}
              </p>
            )}
          </div>

          {/* `.overlay.dark`: the 80px chin holding the small lockup at 48px with the pill at its end — on half of
              black rather than Apple's fifth, and the pill black at a quarter rather than white, because a feed's
              art is light as often as not and white on the glass scored 2.0 over yellow (2026-09-07). */}
          <div data-slot='feature-card-row' className='relative flex h-20 items-center gap-4 bg-black/50 px-4'>
            <AppIcon
              app={app}
              size='tile'
              className='size-12 ring-white/20'
              {...(props.revealLabel === undefined ? {} : { revealLabel: props.revealLabel })}
            />
            <span data-slot='feature-card-row-words' className='min-w-0 flex-1'>
              <span data-slot='feature-card-row-name' className='block truncate text-title-3 font-semibold'>
                {app.name}
              </span>
              <span data-slot='feature-card-row-line' className='block truncate text-callout text-white/56'>
                {app.developer ?? app.subtitle}
              </span>
            </span>
            <span data-slot='feature-card-action' className={buttonVariants({ variant: 'dark', size: 'pill' })}>
              {props.actionLabel}
            </span>
          </div>
        </div>
      </div>
    </IntentLink>
  )
}
