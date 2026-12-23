import type * as React from 'react'
import Image from 'next/image'
import { Badge } from '@altshelf/ui/components/badge'
import { buttonVariants } from '@altshelf/ui/components/button'
import { cn } from '@altshelf/ui/lib/utils'
import { BackLink, type BackTarget } from '@/components/storefront/back-link'
import { fourCornerGradient } from '@/lib/four-corner'
import { isOptimisableImage } from '@/lib/image-hosts'
import { tintStyle } from '@/lib/tint'

/**
 * The product header (redesign §4.3, recipe C): an app's or a source's icon blurred into a field of its own colours,
 * shaded so white words read on any of them, with the icon in front and its own glow behind it.
 *
 * It fills the top of the screen: under the clock on a phone, under the floating bar on an iPad, and under the floating
 * sidebar on a desktop, where its words keep clear of it.
 *
 * The layers come first in the document and the content after them, and nothing around the content has a `z-index`, an
 * opacity or a filter. Any of those would be the root the clear-glass buttons frost, and they would frost nothing.
 *
 * Mature artwork paints nothing here. The icon in front carries its own blur and the control that lifts it.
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
  /** The publisher's colour, as canonical oklch: the ground until the field has loaded, and where there is none. */
  tint?: string | undefined
  /** The icon's address, for the field and the glow. */
  art?: string | undefined
  /** A source's apps' colours, laid over the field from its corners. */
  colours?: readonly string[] | undefined
  /** The artwork is mature, and is not painted. */
  sensitive?: boolean | undefined
  /** The icon tile: an `app-icon` or a `source-icon`, at `hero` size. */
  icon: React.ReactNode
  /** The Get or Add control. */
  actions?: React.ReactNode
  /** Share: in the corner of a phone, at the far end of the row elsewhere. */
  share?: React.ReactNode
  /** The way back, in a phone's other corner. An iPad and a desktop have the chrome's bar for it. */
  back?: BackTarget | undefined
  className?: string | undefined
}

/** A field blurred by 70 and a glow by 60 hold no more detail than a thumbnail, and all three copies share one. */
const ART_SIZES = '128px'

/** What the chrome leaves for the clock on a phone and for the bar on an iPad, taken back. */
const FROM_THE_TOP =
  'phone:-mt-[env(safe-area-inset-top)] tablet:-mt-[calc(max(var(--spacing)*5,env(safe-area-inset-top))+var(--spacing)*18)]'

/** To the screen's left edge under the sidebar, with what is on it kept to the measure. */
const EDGE_TO_EDGE = '-ms-(--dock) ps-[calc(var(--dock)+var(--spare))] pe-(--spare)'

interface HeroArtProps {
  slot: string
  src: string
  className: string
  /** The field is the page's first picture; the copies come from the same file. */
  priority?: boolean
}

function HeroArt(props: HeroArtProps) {
  return (
    <Image
      data-slot={props.slot}
      src={props.src}
      alt=''
      fill
      sizes={ART_SIZES}
      {...(props.priority === true ? { priority: true } : { loading: 'eager' as const })}
      unoptimized={!isOptimisableImage(props.src)}
      // As on `app-icon`: a retry before hydration is an address React did not render.
      suppressHydrationWarning
      className={cn('object-cover data-broken:invisible', props.className)}
    />
  )
}

export function Hero(props: HeroProps) {
  const art = props.sensitive === true ? undefined : props.art
  const corners = fourCornerGradient(props.colours ?? [])

  return (
    <header
      data-slot='hero'
      data-variant={props.variant}
      style={tintStyle(props.tint)}
      className={cn('relative isolate overflow-hidden bg-tint text-white', FROM_THE_TOP, EDGE_TO_EDGE, props.className)}
    >
      {art === undefined ? null : (
        <div
          data-slot='hero-art'
          aria-hidden='true'
          className='pointer-events-none absolute inset-0 scale-160 blur-[70px] saturate-150'
        >
          <HeroArt slot='hero-art-field' src={art} priority className='' />
          <HeroArt slot='hero-art-overlay' src={art} className='rotate-180 opacity-30 mix-blend-overlay saturate-0' />
        </div>
      )}
      {corners === undefined ? null : (
        <div
          data-slot='hero-corners'
          aria-hidden='true'
          style={{ background: corners }}
          className='pointer-events-none absolute inset-0 opacity-60'
        />
      )}
      {/* The veil is for a field that may be white; the publisher's own colour already carries white words. */}
      {art === undefined ? null : (
        <div data-slot='hero-veil' aria-hidden='true' className='pointer-events-none absolute inset-0 bg-black/25' />
      )}
      <div
        data-slot='hero-shade'
        aria-hidden='true'
        className='pointer-events-none absolute inset-0 bg-linear-to-b from-black/40 to-black/72'
      />

      <div
        data-slot='hero-content'
        className='relative flex min-h-100 flex-col items-center justify-end gap-4 px-(--gutter) pt-20 pb-6 text-center tablet:min-h-85 tablet:flex-row tablet:items-end tablet:justify-start tablet:gap-7 tablet:pt-28 tablet:pb-9 tablet:text-start desktop:min-h-71.5 desktop:flex-row desktop:items-center desktop:justify-start desktop:gap-9 desktop:py-10 desktop:text-start'
      >
        {props.back === undefined ? null : (
          <BackLink
            {...props.back}
            className={cn(
              buttonVariants({ variant: 'glass', size: 'icon' }),
              'absolute start-4 hidden size-11 product-corner phone:inline-flex'
            )}
          />
        )}
        <div data-slot='hero-icon' className='relative shrink-0 rounded-icon shadow-lg'>
          {art === undefined ? null : (
            <span
              data-slot='hero-glow'
              aria-hidden='true'
              className='pointer-events-none absolute inset-0 scale-150 blur-[60px]'
            >
              <HeroArt slot='hero-glow-image' src={art} className='' />
            </span>
          )}
          {props.icon}
        </div>

        <div
          data-slot='hero-words'
          className='flex max-w-full min-w-0 flex-col items-center gap-1 tablet:flex-1 tablet:items-start desktop:flex-1 desktop:items-start'
        >
          <div className='flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 tablet:justify-start desktop:justify-start'>
            <h1 data-slot='hero-title' className='text-header font-bold tracking-[-0.02em] text-balance'>
              {props.title}
            </h1>
            {props.badge === undefined ? null : (
              <Badge data-slot='hero-badge' variant='outline' className='border-white/40 text-white uppercase'>
                {props.badge}
              </Badge>
            )}
          </div>
          {props.subtitle === undefined ? null : (
            <p data-slot='hero-subtitle' className='max-w-[46ch] text-body text-white/80'>
              {props.subtitle}
            </p>
          )}
          {props.meta === undefined ? null : (
            <div
              data-slot='hero-meta'
              className='flex flex-wrap items-center justify-center gap-2 text-callout text-white/80 tablet:justify-start desktop:justify-start'
            >
              {props.meta}
            </div>
          )}
          {props.actions === undefined && props.share === undefined ? null : (
            <div
              data-slot='hero-actions'
              className='mt-3 flex w-full items-center justify-center gap-3 tablet:justify-start desktop:justify-start'
            >
              {props.actions}
              {props.share === undefined ? null : (
                <div data-slot='hero-share' className='ms-auto phone:absolute phone:end-4 phone:product-corner'>
                  {props.share}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
