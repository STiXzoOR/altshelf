import type * as React from 'react'
import Image from 'next/image'
import { Badge } from '@altshelf/ui/components/badge'
import { buttonVariants } from '@altshelf/ui/components/button'
import { cn } from '@altshelf/ui/lib/utils'
import { BackLink, type BackTarget } from '@/components/storefront/back-link'
import { PageTop } from '@/components/storefront/page-top'
import { fourCornerGradient } from '@/lib/four-corner'
import { isOptimisableImage } from '@/lib/image-hosts'
import { headerTop } from '@/lib/page-top'
import { tintPair, tintStyle } from '@/lib/tint'
import { UNDER_CLEARANCE } from '@/modules/shell/clearance'

/**
 * The product header (redesign §4.3, recipe C): an app's or a source's icon blurred into a field of its own colours,
 * shaded so white words read on any of them, with the icon in front. Nothing blurred lies around the words: a glow
 * behind the icon would reach over the name.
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
  /** The icon's address, for the field. */
  art?: string | undefined
  /** A source's apps' colours, laid over the field from its corners. */
  colours?: readonly string[] | undefined
  /** The artwork is mature, and is not painted. */
  sensitive?: boolean | undefined
  /** The icon tile: an `app-icon` or a `source-icon`, at `hero` size. */
  icon: React.ReactNode
  /** The Get or Add control. */
  actions?: React.ReactNode
  /** What that opens, in one line beside it: "Opens in AltStore PAL". */
  note?: string | undefined
  /** Share: in the corner of a phone, at the far end of the row elsewhere. */
  share?: React.ReactNode
  /** The way back, in a phone's other corner. An iPad and a desktop have the chrome's bar for it. */
  back?: BackTarget | undefined
  className?: string | undefined
}

/** A field blurred by 50 holds no more detail than a thumbnail. */
const ART_SIZES = '128px'

/** To the screen's left edge under the sidebar, with what is on it kept to the measure. */
const EDGE_TO_EDGE = '-ms-(--dock) ps-[calc(var(--dock)+var(--spare))] pe-(--spare)'

export function Hero(props: HeroProps) {
  const art = props.sensitive === true ? undefined : props.art
  // Each darkened until white reads on it, as on a category's tile: a source's words lie on these.
  const colours = (props.colours ?? []).flatMap((colour) => tintPair(colour)?.tint ?? [])
  const corners = fourCornerGradient(colours)
  const hasTint = tintPair(props.tint) !== undefined
  const top = headerTop({ tint: props.tint, hasArt: art !== undefined, colours })

  return (
    <header
      data-slot='hero'
      data-variant={props.variant}
      style={tintStyle(props.tint)}
      className={cn(
        'relative isolate overflow-hidden bg-tint text-white',
        UNDER_CLEARANCE,
        EDGE_TO_EDGE,
        props.className
      )}
    >
      <PageTop light={top} dark={top} />
      {/* The filter is outside the shade, so it gives back the colour that black takes from the icon. A grey has none
          to give back: a white icon stays exactly as dark as the shade and the veil leave it. */}
      <div
        data-slot='hero-field'
        aria-hidden='true'
        className={cn(
          'pointer-events-none absolute inset-0 overflow-hidden [content-visibility:auto]',
          hasTint ? 'saturate-325' : 'saturate-200'
        )}
      >
        {art === undefined ? null : (
          <Image
            data-slot='hero-art'
            src={art}
            alt=''
            fill
            sizes={ART_SIZES}
            priority
            unoptimized={!isOptimisableImage(art)}
            // As on `app-icon`: a retry before hydration is an address React did not render.
            suppressHydrationWarning
            className='scale-120 object-fill blur-[50px] data-broken:invisible'
          />
        )}
        {art === undefined || !hasTint ? null : <div data-slot='hero-tint' className='absolute inset-0 bg-tint/50' />}
        {corners === undefined ? null : (
          <div data-slot='hero-corners' style={{ background: corners }} className='absolute inset-0 opacity-60' />
        )}
        {/* The veil is for a field that may be white; the publisher's own colour already carries white words. */}
        {art === undefined ? null : <div data-slot='hero-veil' className='absolute inset-0 bg-black/25' />}
        <div data-slot='hero-shade' className='absolute inset-0 bg-linear-to-b from-black/40 to-black/72' />
      </div>
      {/* The icon may be any colour, and what Safari paints above the header is one, on a phone and on an iPad. There
          the header starts from that. */}
      <div
        data-slot='hero-edge'
        aria-hidden='true'
        className='pointer-events-none absolute inset-x-0 top-0 h-16 bg-linear-to-b from-(--page-top) to-transparent hero-edge'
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
        <div
          data-slot='hero-icon'
          className='relative shrink-0 rounded-icon shadow-[0_0_0_1.5px_oklch(1_0_0/0.14),0_16px_50px_oklch(0_0_0/0.35)]'
        >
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
              {props.note === undefined ? null : (
                <span
                  data-slot='hero-note'
                  className='max-w-[16ch] text-start text-xs/4 text-white/80 desktop:max-w-none desktop:text-callout'
                >
                  {props.note}
                </span>
              )}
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
