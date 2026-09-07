import type * as React from 'react'
import Image from 'next/image'
import { Badge } from '@altshelf/ui/components/badge'
import { cn, cva } from '@altshelf/ui/lib/utils'
import { Sensitive } from '@/components/storefront/sensitive'
import { isOptimisableImage } from '@/lib/image-hosts'
import { tintStyle } from '@/lib/tint'

/**
 * `apps.apple.com`'s product header (spec §20.9): a source's or an app's own colour as the ground, its artwork
 * washed over it on the hero material and shaded to the foot, the icon at 194px, the name as the page heading at
 * the header role, the subtitle, a meta line, the actions and, on a source, the fact ribbon.
 *
 * The band is 286px from `lg` with the lockup centred in it, 46px above and below, the icon 26px from the words,
 * all inset by the 40px gutter. The colour arrives through the `--tint` pair set as an inline style by `tintStyle`
 * (ADR 0040) — never a literal — and the artwork is `next/image` under a layer of `blur(100px) saturate(1.5)`, so
 * whatever a publisher shipped becomes a wash of its own colours rather than a picture competing with the words;
 * the gradient from a fifth of the way down to 60 % black at the foot is the App Store's own shade. Nothing on the
 * tint is dimmed with opacity, where the App Store sets its subtitle at 60 %: the pair guarantees AA for solid
 * white only (§19.5), so the quieter lines are quieter by size and weight.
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

/** The sizes the hero paints its art at. It is a background, so the viewport is the size. */
const ART_SIZES = '(min-width: 1000px) 1280px, 100vw'

/**
 * The tile under the icon. An app's icon has its own edge and a shadow, as apps.apple.com draws it, and no ring; a
 * source's round mark sits on the tint with no edge of its own, so the ring is what separates it from the ground.
 */
const tileVariants = cva('relative shrink-0 shadow-lg', {
  variants: {
    variant: {
      app: 'rounded-icon',
      // The same 128 and 194 an app's icon has, so the two pages measure the same at every width.
      source: 'size-32 rounded-full ring-2 ring-white/30 lg:size-48.5'
    }
  }
})

export function Hero(props: HeroProps) {
  const art =
    props.art === undefined ? null : (
      <div data-slot='hero-art' aria-hidden='true' className='absolute inset-0'>
        <Image
          data-slot='hero-art-image'
          src={props.art}
          alt=''
          fill
          sizes={ART_SIZES}
          // The hero is the top of every product page, and its art the page's largest paint: never lazy.
          priority
          unoptimized={!isOptimisableImage(props.art)}
          // At 80 % so the publisher's colour shows through a dark icon; the wash does the rest.
          className='object-cover opacity-80'
        />
        {/* `.blur`: the wash that turns the artwork into its own colours. */}
        <div data-slot='hero-wash' className='absolute inset-0 backdrop-material-hero' />
      </div>
    )

  return (
    <header
      data-slot='hero'
      data-variant={props.variant}
      style={tintStyle(props.tint)}
      // From `lg` the band is the App Store's 286px and the words sit in its vertical middle.
      className={cn(
        'relative isolate overflow-hidden bg-tint text-tint-foreground sm:min-h-52 lg:flex lg:min-h-71.5 lg:flex-col lg:justify-center',
        props.className
      )}
    >
      {/* The two layers under the words: the artwork with its wash, then the shade that keeps white legible. */}
      {art === null ? null : props.sensitive === true ? (
        <Sensitive revealLabel={props.revealLabel ?? 'Show this artwork'} labelled className='absolute inset-0'>
          {art}
        </Sensitive>
      ) : (
        art
      )}
      {art === null ? null : (
        <>
          {/* A veil over the wash: a light icon washes light, and on AltStore's own page the title scored 2.7 and
              Share 2.7 on it (2026-09-07); the shade below only reaches the foot. */}
          <div data-slot='hero-veil' aria-hidden='true' className='absolute inset-0 bg-black/35' />
          <div
            data-slot='hero-shade'
            aria-hidden='true'
            className='absolute inset-0 bg-linear-to-b from-transparent from-20% to-black/60'
          />
        </>
      )}

      <div
        data-slot='hero-content'
        className='relative flex flex-wrap items-center gap-x-4 gap-y-5 px-4 pt-14 pb-6 sm:gap-x-6 sm:p-6 lg:gap-x-6.5 lg:px-10 lg:py-11.5'
      >
        <div data-slot='hero-icon' className={tileVariants({ variant: props.variant })}>
          {props.icon}
        </div>

        <div data-slot='hero-words' className='flex min-w-0 flex-1 flex-col'>
          <div className='flex flex-wrap items-center gap-x-2.5 gap-y-1'>
            {/* `letter-spacing: -0.68px` at 34 on apps.apple.com's product header: two hundredths of an em. */}
            <h1 data-slot='hero-title' className='text-header font-bold tracking-[-0.02em] text-balance'>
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
            <p data-slot='hero-subtitle' className='mt-1 text-title-2 font-bold text-white/60'>
              {props.subtitle}
            </p>
          )}
          {props.meta === undefined ? null : (
            <div data-slot='hero-meta' className='mt-2 flex flex-wrap items-center gap-2 text-body text-white/60'>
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
