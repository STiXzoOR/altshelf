import type * as React from 'react'
import Image from 'next/image'
import type { AppView, Listing, Screenshot } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { cn } from '@altshelf/ui/lib/utils'
import { AppIcon } from '@/components/storefront/app-icon'
import { ArtImage } from '@/components/storefront/art-image'
import { IntentLink } from '@/components/storefront/intent-link'
import { Lockup } from '@/components/storefront/lockup'
import { Sensitive } from '@/components/storefront/sensitive'
import { cardScreenshots } from '@/lib/card-screenshots'
import { isOptimisableImage } from '@/lib/image-hosts'
import { tintStyle } from '@/lib/tint'
import { washArt } from '@/lib/wash-art'

/**
 * The one card with a picture and a headline (redesign §6): a hero on the Apps, Games and category pages, a card on
 * Today, and what a source features.
 *
 * Bottom to top: the publisher's colour, a wash of the app's own icon, the pictures whole and uncropped, and the
 * words on a shade that rises from the foot. The shade is a gradient and not a frost. The wash under it is already
 * blurred, and the clear pill in the lockup is then the only thing in the card that blurs what is behind it.
 *
 * The headline is the card's one link, stretched over the card, so the lockup is words to a pointer and its Get lies
 * over the link beside it. A mature app is the exception: its link keeps to the words, because the control that lifts
 * the blur covers the pictures, and nothing of its artwork is painted as a wash, which no reader could blur.
 */
interface EditorialCardProps {
  /** `expanded` is a hero's height, `today` a Today card's. */
  variant: 'expanded' | 'today'
  listing: Listing
  /** The line over the headline, in the caller's words. */
  eyebrow: string
  /** A story's own headline. Without one the app's subtitle is the headline, or its name when it has none. */
  title?: string | undefined
  blurb?: string | undefined
  /** A picture of the story's own, in place of the app's screenshots. */
  image?: string | undefined
  /** The colour pair of the story, from `tintStyle`, in place of the app's. */
  tint?: React.CSSProperties | undefined
  href: string
  /** The app's Get, beside the card's link. */
  action?: React.ReactNode
  labelWords: Readonly<Record<Label, string>>
  /** The heading level the headline sits at in the page's outline. */
  level?: 2 | 3 | 4 | undefined
  /** What lifts the blur on a mature app's artwork. */
  revealLabel?: string | undefined
  /** The card leads the page, so its first picture is fetched first. */
  priority?: boolean | undefined
  /**
   * The wide card of a row: its picture beside its words, and as tall as the row, except on a phone. A story's picture is
   * wide, so it stands over the words until the card is 900 across.
   */
  stretch?: boolean | undefined
  className?: string | undefined
}

/** The wash holds no detail: this is every pixel a 40px blur can show. */
const FILL_SIZES = '128px'
const UPRIGHT_SIZES = '(min-width: 740px) 136px, 29vw'
const WIDE_SIZES = '(min-width: 740px) 560px, 92vw'
const IMAGE_SIZES = '(min-width: 1000px) 640px, 100vw'

const isWide = (shot: Screenshot): boolean => (shot.width ?? 0) > (shot.height ?? 0)

/** The upright ones side by side, else one wide one. Three phones across a card are a row; two landscapes are slivers. */
function shotsOf(app: AppView): readonly Screenshot[] {
  const shots = cardScreenshots(app.screenshots)
  const upright = shots.filter((shot) => !isWide(shot))

  return upright.length > 0 ? upright : shots.slice(0, 1)
}

/** Pictures that go once none of them loads. The icon comes next to them in the markup, and shows then. */
const UNTIL_BROKEN = 'peer not-has-[img:not([data-broken])]:hidden'
const ONCE_BROKEN = 'hidden peer-not-has-[img:not([data-broken])]:flex'

/** A phone's screen, which is what a feed that gave no measurements sent, and as tall as a picture may stand. */
const PHONE = { width: 1170, height: 2532 }

function ratioOf(shot: Screenshot): string {
  const width = shot.width ?? PHONE.width
  const height = shot.height ?? PHONE.height
  const isTaller = width / height < PHONE.width / PHONE.height

  return isTaller ? `${PHONE.width} / ${PHONE.height}` : `${width} / ${height}`
}

/**
 * The approved heights: a hero's, and a Today card's, which on a phone is shorter when it has no picture. A hero with its
 * words beside its pictures is as low as a Today card.
 */
function heightOf(variant: 'expanded' | 'today', hasPictures: boolean, isStretched: boolean): string {
  if (variant === 'expanded') {
    return cn('phone:h-122', isStretched ? 'h-100' : 'h-137')
  }

  return cn('h-100', hasPictures ? 'phone:h-120.5' : 'phone:h-full phone:max-h-120.5 phone:min-h-100')
}

interface ShotsProps {
  shots: readonly Screenshot[]
  priority: boolean
  /** Beside the words and not over them. */
  isStretched: boolean
}

function Shots(props: ShotsProps) {
  return (
    <div
      data-slot='editorial-card-shots'
      aria-hidden='true'
      // It runs under the words' empty top, and is cut there: no word ever lies on a screenshot.
      // Beside the words there is nothing to cut, and a cut would show in the pictures' shadow.
      className={cn(
        UNTIL_BROKEN,
        'flex min-h-0 min-w-0 flex-1 items-start justify-center gap-4 overflow-hidden px-5 pt-6 phone:gap-3',
        props.isStretched ? 'overflow-visible phone:-mb-6 phone:overflow-hidden' : '-mb-6'
      )}
    >
      {props.shots.map((shot, index) => (
        <span
          key={shot.url}
          data-slot='editorial-card-shot'
          style={{ aspectRatio: ratioOf(shot) }}
          className={cn(
            'relative block overflow-hidden rounded-xl shadow-[0_12px_30px_rgb(0_0_0/0.35)] not-has-[img]:hidden has-data-broken:hidden',
            isWide(shot) ? 'w-full max-w-140' : 'w-[29%] max-w-34',
            index === 1 && 'mt-5'
          )}
        >
          <ArtImage
            src={shot.url}
            sizes={isWide(shot) ? WIDE_SIZES : UPRIGHT_SIZES}
            priority={props.priority && index === 0}
            className='object-cover'
          />
        </span>
      ))}
    </div>
  )
}

interface IconArtProps {
  app: AppView
  isStretched: boolean
  revealLabel?: string | undefined
  /** Behind pictures, and shown when none of them loads. The pictures' own blur covers it too. */
  isBehind?: boolean
}

/**
 * It runs under the words' empty top, as the pictures do. Where the words need more room its top is what goes: a word
 * never lies on it, and nothing at the card's foot is cut.
 */
function IconArt(props: IconArtProps) {
  const isBehind = props.isBehind === true

  return (
    <div
      data-slot='editorial-card-icon'
      aria-hidden={isBehind ? 'true' : undefined}
      className={cn(
        'relative -z-1 min-h-0 items-end justify-end px-7 pt-7 pb-2',
        isBehind ? ONCE_BROKEN : 'flex',
        props.isStretched ? 'phone:-mb-10' : '-mb-12 phone:-mb-10'
      )}
    >
      <span className='block rotate-6'>
        <AppIcon
          app={isBehind ? { ...props.app, sensitive: false } : props.app}
          size='hero'
          className='size-36 shadow-[0_24px_50px_rgb(0_0_0/0.35)] tablet:size-44 desktop:size-44'
          {...(props.revealLabel === undefined ? {} : { revealLabel: props.revealLabel })}
        />
      </span>
    </div>
  )
}

function Art(props: EditorialCardProps) {
  const app = props.listing.app
  const isFirst = props.priority === true
  const isStretched = props.stretch === true
  const shots = shotsOf(app)

  if (props.image !== undefined) {
    const picture = <ArtImage src={props.image} sizes={IMAGE_SIZES} priority={isFirst} className='object-cover' />

    // A story's own picture leaves its place to the words when it breaks, or the card's colour beside them.
    return isStretched ? (
      <div
        data-slot='editorial-card-image'
        className='relative aspect-video min-h-0 w-full phone:aspect-3/2 @min-[900px]:aspect-auto @min-[900px]:self-stretch @max-[900px]:not-has-[img]:hidden @max-[900px]:has-data-broken:hidden'
      >
        {picture}
      </div>
    ) : (
      <>
        <div data-slot='editorial-card-image' className={cn(UNTIL_BROKEN, 'relative aspect-3/2 min-h-0 w-full')}>
          {picture}
        </div>
        <IconArt app={app} isStretched={false} isBehind />
      </>
    )
  }
  if (shots.length > 0) {
    return (
      <>
        <Shots shots={shots} priority={isFirst} isStretched={isStretched} />
        <IconArt app={app} isStretched={isStretched} isBehind />
      </>
    )
  }

  return <IconArt app={app} isStretched={isStretched} revealLabel={props.revealLabel} />
}

export function EditorialCard(props: EditorialCardProps) {
  const app = props.listing.app
  const isMature = app.sensitive === true
  const isStretched = props.stretch === true
  const isStory = isStretched && props.image !== undefined
  const Heading = `h${props.level ?? 3}` as const
  const title = props.title ?? app.subtitle ?? app.name
  const hasPictures = props.image !== undefined || shotsOf(app).length > 0
  const fill = isMature ? undefined : (props.image ?? washArt(app))

  // The app's own line is not said twice: where it is the headline, the lockup under it names the developer.
  const { subtitle, ...unlined } = app
  const lockupOf: Listing = title === subtitle ? { ...props.listing, app: unlined } : props.listing

  const art = <Art {...props} />
  const colour = props.tint ?? tintStyle(app.tint)

  const card = (
    <article
      data-slot='editorial-card'
      data-variant={props.variant}
      style={colour}
      className={cn(
        'relative isolate flex flex-col overflow-hidden rounded-4xl bg-tint text-white shadow-[0_4px_14px_oklch(0_0_0/0.07)] ring-1 ring-foreground/5 phone:rounded-3xl dark:shadow-[0_4px_14px_oklch(0_0_0/0.4)] dark:ring-foreground/9',
        'transition-[scale] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] has-[a:active]:scale-[0.985] motion-reduce:transition-none',
        'has-[[data-slot=editorial-card-link]:focus-visible]:ring-3 has-[[data-slot=editorial-card-link]:focus-visible]:ring-ring',
        heightOf(props.variant, hasPictures, isStretched),
        isStretched &&
          !isStory &&
          'grid grid-cols-[minmax(0,1.15fr)_minmax(340px,1fr)] items-center phone:flex phone:items-stretch',
        isStory &&
          'h-auto @min-[900px]:grid @min-[900px]:min-h-100 @min-[900px]:grid-cols-[minmax(0,1.15fr)_minmax(340px,1fr)]',
        props.className
      )}
    >
      {fill === undefined || fill === '' ? null : (
        // Off screen it costs no paint. On a box of its own, because the containment would clip the card's shadow and its
        // focus ring; and with the ground on it too, because a blend reaches no further than the containment.
        <span aria-hidden='true' className='absolute inset-0 -z-1 overflow-hidden bg-tint [content-visibility:auto]'>
          <Image
            data-slot='editorial-card-fill'
            src={fill}
            alt=''
            fill
            sizes={FILL_SIZES}
            unoptimized={!isOptimisableImage(fill)}
            suppressHydrationWarning
            className={cn(colour === undefined ? 'hero-fill' : 'hero-glow', 'object-fill data-broken:invisible')}
          />
        </span>
      )}
      {isStretched ? (
        // Under the pictures, and across the card: a shade as wide as the words would end in an edge beside the picture.
        // It holds higher than the shade under words alone: a story's headline may have five lines, and one more over it.
        <span
          data-slot='editorial-card-shade'
          aria-hidden='true'
          className={cn(
            'absolute inset-0 -z-1 bg-[linear-gradient(0deg,oklch(0_0_0/0.62),oklch(0_0_0/0.34)_70%,transparent)] mask-[linear-gradient(90deg,transparent_10%,black_50%)] phone:hidden',
            isStory && 'hidden @min-[900px]:block'
          )}
        />
      ) : null}
      {isMature && hasPictures ? (
        <Sensitive revealLabel={props.revealLabel ?? 'Show this artwork'} labelled>
          {art}
        </Sensitive>
      ) : (
        art
      )}
      <div
        data-slot='editorial-card-words'
        className={cn(
          'mt-auto grid shrink-0 grid-cols-1 gap-4 bg-[linear-gradient(0deg,oklch(0_0_0/0.62),oklch(0_0_0/0.34)_60%,transparent)] p-6 pt-12 phone:p-5 phone:pt-10',
          // Beside its picture the words have the whole height, and the card's own shade.
          isStretched &&
            !isStory &&
            'mt-0 content-end self-stretch bg-none phone:mt-auto phone:bg-[linear-gradient(0deg,oklch(0_0_0/0.62),oklch(0_0_0/0.34)_60%,transparent)]',
          isStory && '@min-[900px]:mt-0 @min-[900px]:content-end @min-[900px]:self-stretch @min-[900px]:bg-none',
          isMature && 'relative'
        )}
      >
        {/* One column that cannot grow: a source's name in the eyebrow may be one long word. */}
        <div className='grid grid-cols-1 gap-1'>
          <p
            data-slot='editorial-card-eyebrow'
            className='truncate text-callout font-semibold tracking-[0.02em] text-white/85 uppercase'
          >
            {props.eyebrow}
          </p>
          <Heading
            data-slot='editorial-card-title'
            dir='auto'
            // 28 on 32 on every device: the desktop's own `text-header` is 34 on 40.
            className={cn(
              'line-clamp-2 text-header font-bold break-words desktop:text-large-title desktop:leading-8',
              // A story's headline is a sentence, and its card grows with it.
              isStory && 'phone:line-clamp-3 tablet:line-clamp-5 desktop:line-clamp-5'
            )}
          >
            <IntentLink
              data-slot='editorial-card-link'
              href={props.href}
              // The headline may not say which app this is; a list of links read aloud has nothing else to go by.
              aria-label={title === app.name ? undefined : `${title}, ${app.name}`}
              className='outline-none after:absolute after:inset-0 after:z-1'
            >
              {title}
            </IntentLink>
          </Heading>
          {props.blurb === undefined || props.blurb === '' ? null : (
            <p data-slot='editorial-card-blurb' dir='auto' className='line-clamp-2 text-body text-white/80'>
              {props.blurb}
            </p>
          )}
        </div>
        {/* `static`, so the row's own box does not lie over the card's link. */}
        <Lockup
          listing={lockupOf}
          size={48}
          tone='on-colour'
          action={props.action}
          labelWords={props.labelWords}
          revealLabel={props.revealLabel}
          className='static'
        />
      </div>
    </article>
  )

  // Its own width decides how a story lies, and no box can ask for its own.
  return isStory ? <div className='@container'>{card}</div> : card
}
