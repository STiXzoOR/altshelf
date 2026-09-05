import type * as React from 'react'
import Image from 'next/image'
import { Badge } from '@altshelf/ui/components/badge'
import { cn, cva } from '@altshelf/ui/lib/utils'
import { Sensitive } from '@/components/storefront/sensitive'
import { isOptimisableImage } from '@/lib/image-hosts'
import { tintStyle } from '@/lib/tint'

/**
 * The product hero (§19.6): a source's or an app's own colour as the ground, its artwork blurred over it, the icon
 * tile, the name as the page heading, the subtitle, a meta line, the actions and, on a source, the fact ribbon.
 *
 * `apps.apple.com` paints the app's colour full-bleed with white words; AltStore's phone header does the same; the
 * Astro site blurred the first screenshot. This is all three. The colour arrives through the `--tint` pair set as
 * an inline style by `tintStyle` (ADR 0040) — never a literal — and the artwork is `next/image` at `blur-3xl`, so
 * whatever a publisher shipped becomes a wash of its own colours rather than a picture competing with the words.
 * A shade to black at the foot is what keeps white legible over any artwork; over the bare tint, `tintPair` has
 * already darkened the ground until white reads. Nothing on the tint is dimmed with opacity: the pair guarantees
 * AA for solid white only, and browsers composite in gamma space, so white at 80 % over a ground that just passes
 * lands near 3:1. The quieter lines are quieter by size and weight.
 *
 * The icon is the caller's: an `app-icon` at `hero` size, morphing from the row it was opened from, or a
 * `source-icon`. The hero does not know which; the `variant` only decides the tile's corner and where the ribbon
 * goes. Artwork from a flagged source sits inside `Sensitive`, as every artwork does (§9).
 */
interface HeroProps {
  variant: 'app' | 'source'
  /** The name. It is the page's `h1`. */
  title: string
  subtitle?: string | undefined
  /** One line under the subtitle: "Free · AltStore PAL · 3 sources", or a source's trust and health. */
  meta?: React.ReactNode
  /** A word beside the name — `Beta` — in the caller's words. */
  badge?: string | undefined
  /** The publisher's colour, as canonical oklch. Without it the key colour is the hero, which is AltShelf's own. */
  tint?: string | undefined
  /** The artwork behind everything: a source's header image, an app's first screenshot, else its icon. */
  art?: string | undefined
  /** The artwork is from a flagged source, and stays blurred until the reader lifts it. */
  sensitive?: boolean | undefined
  /** What the control that lifts the blur is called. Required with `sensitive` — §18. */
  revealLabel?: string | undefined
  /** The icon tile: an `app-icon` at `hero` size or a `source-icon`. */
  icon: React.ReactNode
  /** The Get or Add control, Share, and whatever else belongs on the hero. */
  actions?: React.ReactNode
  /** A source's fact ribbon, carried inside the hero. */
  ribbon?: React.ReactNode
  className?: string | undefined
}

/** §19.3: the sizes the hero paints its art at. It is a background, so the viewport is the size. */
const ART_SIZES = '(min-width: 64rem) 1280px, 100vw'

/**
 * The tile under the icon. An app's icon has its own edge and a shadow, as apps.apple.com draws it, and no ring; a
 * source's round mark sits on the tint with no edge of its own, so the ring is what separates it from the ground.
 */
const tileVariants = cva('relative shrink-0 shadow-lg', {
  variants: {
    variant: {
      app: 'rounded-icon',
      source: 'size-24 rounded-full ring-2 ring-white/30 sm:size-32 lg:size-48'
    }
  }
})

export function Hero(props: HeroProps) {
  const art =
    props.art === undefined ? null : (
      <div data-slot='hero-art' aria-hidden='true' className='absolute inset-0'>
        <Image
          src={props.art}
          alt=''
          fill
          sizes={ART_SIZES}
          unoptimized={!isOptimisableImage(props.art)}
          className='scale-110 object-cover opacity-60 blur-3xl saturate-150'
        />
      </div>
    )

  return (
    <header
      data-slot='hero'
      data-variant={props.variant}
      style={tintStyle(props.tint)}
      // From `lg` the band is a fixed height and the words sit in its vertical middle, as apps.apple.com
      // centres an app's lockup in its 286px header rather than pinning it to the top.
      className={cn(
        'relative isolate overflow-hidden bg-tint text-tint-foreground sm:min-h-52 lg:flex lg:min-h-72 lg:flex-col lg:justify-center',
        props.className
      )}
    >
      {/* The two layers under the words: the artwork, then the shade that keeps white legible over it. */}
      {art === null ? null : props.sensitive === true ? (
        <Sensitive revealLabel={props.revealLabel ?? 'Show this artwork'} labelled className='absolute inset-0'>
          {art}
        </Sensitive>
      ) : (
        art
      )}
      {art === null ? null : (
        <div
          data-slot='hero-shade'
          aria-hidden='true'
          className='absolute inset-0 bg-linear-to-b from-transparent via-black/20 to-black/60'
        />
      )}

      <div
        data-slot='hero-content'
        className='relative mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-5 px-4 pt-14 pb-6 sm:gap-x-6 sm:p-6 lg:gap-x-8 lg:px-10 lg:py-10'
      >
        <div data-slot='hero-icon' className={tileVariants({ variant: props.variant })}>
          {props.icon}
        </div>

        <div data-slot='hero-words' className='flex min-w-0 flex-1 flex-col'>
          <div className='flex flex-wrap items-center gap-x-2.5 gap-y-1'>
            <h1
              data-slot='hero-title'
              className='text-xl font-bold text-balance sm:text-2xl lg:text-4xl lg:tracking-tight'
            >
              {props.title}
            </h1>
            {props.badge === undefined ? null : (
              <Badge
                data-slot='hero-badge'
                variant='outline'
                className='border-tint-foreground/40 text-tint-foreground uppercase'
              >
                {props.badge}
              </Badge>
            )}
          </div>
          {props.subtitle === undefined ? null : (
            <p
              data-slot='hero-subtitle'
              className='mt-0.5 text-sm font-medium sm:text-base lg:mt-1 lg:text-lg lg:font-semibold'
            >
              {props.subtitle}
            </p>
          )}
          {props.meta === undefined ? null : (
            <div data-slot='hero-meta' className='mt-1 flex flex-wrap items-center gap-2 text-xs sm:text-sm'>
              {props.meta}
            </div>
          )}
          {props.actions === undefined ? null : (
            <div data-slot='hero-actions' className='mt-3 flex flex-wrap items-center gap-2.5 lg:mt-4'>
              {props.actions}
            </div>
          )}
        </div>

        {/* A source's ribbon wraps onto its own row under the icon and the words, at every width. */}
        {props.ribbon === undefined ? null : (
          <div data-slot='hero-ribbon' className='basis-full'>
            {/* The width cap sits inside: on the flex item it would shrink the basis and let the row fit beside
                the words, which is exactly the squeeze this row exists to avoid. */}
            <div className='lg:max-w-2xl'>{props.ribbon}</div>
          </div>
        )}
      </div>
    </header>
  )
}
