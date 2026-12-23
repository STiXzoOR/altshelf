import Image from 'next/image'
import type { Listing, Screenshot } from '@altshelf/constants/catalog'
import { buttonVariants } from '@altshelf/ui/components/button'
import { cn } from '@altshelf/ui/lib/utils'
import { AppIcon } from '@/components/storefront/app-icon'
import { IntentLink } from '@/components/storefront/intent-link'
import { Sensitive } from '@/components/storefront/sensitive'
import { isOptimisableImage } from '@/lib/image-hosts'
import { tintStyle } from '@/lib/tint'

/**
 * `apps.apple.com`'s expanded-media card (spec §20.6), the lead of its Apps and grouping pages, read from the
 * grouping page's DOM and stylesheet on 2026-09-06.
 *
 * `.container`: the artwork's colour as the ground — here the publisher's tint through the pair (ADR 0040) — radius
 * 17 on a 1px hairline border, `overflow: hidden`, no shadow; 390 × 520 full-bleed on a phone, 554 × 729 on a tablet,
 * 1100 × 538 from `lg`. `.image-container`: the picture at the card's height at its own ratio, `position: absolute;
 * inset-inline-end: 0; width: auto` from `lg` — the editorial art is pinned to the end — and centred below. A
 * publisher's screenshot is portrait, so this is the whole screenshot standing on the tint rather than the band
 * `object-cover` cut out of its middle. `.gradient`: a 40px backdrop blur painted with the colour at a quarter and
 * masked to the words' corner (`hero-gradient` in `globals.css`), which is all that protects the words — no frosted
 * band and no chin. `.metadata-container`: absolute at the foot, 40 % wide at 40 / 40 from `xl`, half at 20 / 20
 * from `lg`, the column and centred below: the eyebrow at the tall callout, the title at 34 / 40, the subtitle at
 * 13 / 18, then `.lockup-container` — a white .1 hairline 20 above, 20 of padding, 350 wide from `lg` — with the
 * 64px icon, the words at 15 / 20, and the transparent pill at 15 / 20 bold on white .25.
 *
 * The whole card is one link, as the Today card is: the lockup's words are words and the View label is a `span`
 * carrying `buttonVariants`. Every word is white at the App Store's on-dark alphas, because `tintPair` has already
 * made the ground dark enough (§19.5). Artwork from a flagged source sits inside `Sensitive` (§9).
 */
interface HeroCardProps {
  listing: Listing
  /** The line over the title — the app's category, or the shelf's own word, in the caller's words. */
  eyebrow: string
  /** The pill's words. A label, not a control: the card is the link. */
  actionLabel: string
  href: string
  /** The heading level the card's title sits at in the page's outline. */
  level?: 2 | 3 | 4
  /** What lifts the blur on artwork from a flagged source. An English default lives beside `AppIcon`. */
  revealLabel?: string | undefined
  /** The strip's first card: its picture is the page's largest paint above the fold, so it loads eagerly. */
  priority?: boolean | undefined
  className?: string | undefined
}

/** The card's height at each width (§20.6): 390 × 520, 554 × 729's card at 699, 1100 × 540's picture at 538. */
const CARD_HEIGHT = { phone: 520, tablet: 699, desktop: 538 } as const

/**
 * The picture stands at the card's height at its own ratio, so its width is the height times the ratio — 248 at
 * 1440 for a phone screenshot — and that is what the optimiser is asked for. Asking for the column's 1100 fetched a
 * 1200px file for a 248px picture, four times over on the strip, which is most of what pushed the Apps page past
 * its image budget on 2026-09-06. A shot with no dimensions falls back to the column.
 */
function artSizes(shot: Screenshot): string {
  if (shot.width === undefined || shot.height === undefined) {
    return '(min-width: 1000px) 1100px, 100vw'
  }
  const ratio = shot.width / shot.height
  const at = (height: number) => Math.ceil(height * ratio)

  return `(min-width: 1000px) ${at(CARD_HEIGHT.desktop)}px, (min-width: 484px) ${at(CARD_HEIGHT.tablet)}px, ${at(CARD_HEIGHT.phone)}px`
}

/** `.artwork-component img`: the card's height, its own width, never covering. */
const ART_CLASS = 'h-full w-auto max-w-none lg:ms-auto'

/** The fill wants no detail: a 256px picture holds every pixel a 40px blur can show. */
const FILL_SIZES = '256px'

interface ArtProps {
  shot: Screenshot
  priority: boolean
  className?: string | undefined
}

/**
 * `next/image` needs both dimensions to build its `srcset`; a feed that gave neither gets the plain element rather
 * than a guessed ratio. `lg:ms-auto` is `inset-inline-end: 0`: the picture is pinned to the card's end from `lg`
 * and centred below.
 */
function Art(props: ArtProps) {
  const shot = props.shot
  if (shot.width === undefined || shot.height === undefined) {
    // eslint-disable-next-line @next/next/no-img-element -- no dimensions to give `next/image`; see above.
    return (
      <img
        data-slot='hero-card-art'
        src={shot.url}
        alt=''
        decoding='async'
        loading={props.priority ? 'eager' : 'lazy'}
        fetchPriority={props.priority ? 'high' : undefined}
        className={cn(ART_CLASS, props.className)}
      />
    )
  }

  return (
    <Image
      data-slot='hero-card-art'
      src={shot.url}
      width={shot.width}
      height={shot.height}
      sizes={artSizes(shot)}
      alt=''
      priority={props.priority}
      fetchPriority={props.priority ? 'high' : undefined}
      unoptimized={!isOptimisableImage(shot.url)}
      className={cn(ART_CLASS, props.className)}
    />
  )
}

interface FillProps {
  src: string
}

/**
 * The card's own wash (2026-09-07): the first screenshot — or the icon, when there is none — blurred and saturated
 * to cover the card under the sharp picture, so no flat tint is left. Apple's editorial art covers its card.
 */
function Fill(props: FillProps) {
  return (
    <Image
      data-slot='hero-card-fill'
      src={props.src}
      alt=''
      fill
      sizes={FILL_SIZES}
      unoptimized={!isOptimisableImage(props.src)}
      className='hero-fill object-cover'
    />
  )
}

export function HeroCard(props: HeroCardProps) {
  const app = props.listing.app
  const shot = app.screenshots?.[0]
  const second = app.screenshots?.[1]
  const Heading = `h${props.level ?? 3}` as const
  const reveal = props.revealLabel === undefined ? {} : { revealLabel: props.revealLabel }
  // Nothing of a flagged source's artwork is painted outside the blur a reader lifts (§9), the fill included.
  const fillSrc = app.sensitive === true ? undefined : (shot?.url ?? (app.iconUrl === '' ? undefined : app.iconUrl))

  return (
    <IntentLink
      data-slot='hero-card'
      href={props.href}
      className={cn(
        'group/hero block rounded-none outline-none focus-visible:ring-3 focus-visible:ring-ring/30 sm:rounded-xl',
        props.className
      )}
    >
      <div
        data-slot='hero-card-ground'
        // The colour is set whether or not there is a screenshot: it is what shows while the picture loads, and
        // what stays if it never does, so the card is never on the key colour by accident.
        style={tintStyle(app.tint)}
        // 3:4 on the border box, as the App Store's phone and tablet cards are; 1100 × 540 with the border from lg.
        className='relative isolate aspect-3/4 overflow-hidden rounded-none border-0 border-black/10 bg-tint text-white/92 sm:rounded-xl sm:border lg:aspect-[1100/540] dark:border-white/10'
      >
        {/* The wash under everything: the screenshot or the icon, blurred to cover. */}
        {fillSrc === undefined ? null : <Fill src={fillSrc} />}

        {/* `.image-container`: the picture centred, and pinned to the inline end from lg, with the second one beside
            it there. Without a screenshot the icon stands centred, large on the wash. */}
        <div
          data-slot='hero-card-picture'
          aria-hidden='true'
          className='absolute inset-0 flex items-center justify-center lg:gap-5'
        >
          {shot === undefined ? (
            <AppIcon app={app} size='hero' {...reveal} />
          ) : app.sensitive === true ? (
            <Sensitive revealLabel={props.revealLabel ?? 'Show this artwork'} labelled className='h-full'>
              <Art shot={shot} priority={props.priority === true} />
            </Sensitive>
          ) : (
            <>
              <Art shot={shot} priority={props.priority === true} />
              {second === undefined ? null : <Art shot={second} priority={false} className='hidden lg:ms-0 lg:block' />}
            </>
          )}
        </div>

        {/* `.gradient`: the words' corner blurred and tinted; nothing else lies over the picture. */}
        <span aria-hidden='true' data-slot='hero-card-gradient' className='hero-gradient absolute inset-0' />

        <div
          data-slot='hero-card-words'
          className='absolute start-0 bottom-0 w-full px-5 pb-5 text-center text-pretty lg:w-1/2 lg:text-start xl:w-2/5 xl:ps-10 xl:pe-0 xl:pb-10'
        >
          {/* `.eyebrow`: `--callout-emphasized-tall`, 12 / 17 semibold at white .64, 8 under from lg and 4 below. */}
          <p
            data-slot='hero-card-eyebrow'
            className='mb-1 text-callout leading-4.25 font-semibold text-white/64 uppercase mix-blend-plus-lighter lg:mb-2'
          >
            {props.eyebrow}
          </p>
          <Heading data-slot='hero-card-title' className='text-title-1 font-bold text-white/92 lg:text-header'>
            {app.name}
          </Heading>
          {app.subtitle === undefined ? null : (
            <p
              data-slot='hero-card-subtitle'
              className='mt-2 line-clamp-2 text-headline leading-4.5 text-white/64 mix-blend-plus-lighter'
            >
              {app.subtitle}
            </p>
          )}

          {/* `.lockup-container`: the hairline, then the row's 64px icon, the words and the transparent pill. */}
          <div
            data-slot='hero-card-lockup'
            className='mt-5 flex w-full items-center gap-4 border-t border-white/10 pt-5 pb-2.5 text-start lg:max-w-87.5 lg:pb-0'
          >
            <AppIcon app={app} size='tile' className='ring-white/20' {...reveal} />
            <span data-slot='hero-card-lockup-words' className='min-w-0 flex-1'>
              <span data-slot='hero-card-lockup-name' className='line-clamp-2 text-title-3 font-semibold text-white/92'>
                {app.name}
              </span>
              <span data-slot='hero-card-lockup-line' className='block truncate text-headline text-white/64'>
                {app.developer ?? app.subtitle}
              </span>
            </span>
            <span
              data-slot='hero-card-action'
              // `.get-button.transparent-on-light`: the App Store's 34px at 15 bold, black at a quarter — a feed's art
              // is light as often as not (2026-09-07) — where a row's pill is 32 at 13.
              className={cn(buttonVariants({ variant: 'dark', size: 'pill' }), 'h-8.5 px-4 text-title-3')}
            >
              {props.actionLabel}
            </span>
          </div>
        </div>
      </div>
    </IntentLink>
  )
}
