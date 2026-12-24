import type * as React from 'react'
import type { Listing, SourceView } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { cn } from '@altshelf/ui/lib/utils'
import { ArtImage } from '@/components/storefront/art-image'
import { GetButton } from '@/components/storefront/get-flow'
import { IntentLink } from '@/components/storefront/intent-link'
import { Lockup } from '@/components/storefront/lockup'
import { SourceIcon } from '@/components/storefront/source-icon'
import { fourCornerGradient } from '@/lib/four-corner'
import { tintPair, tintStyle } from '@/lib/tint'
import { appTarget } from '@/modules/storefront/get-links'

/**
 * One source with its header image and the apps it puts first (redesign §7.6), on a ground painted from their colours
 * (recipe D).
 *
 * The picture is beside the words, or over them on a phone, and no word lies on it. So white has to read on the ground
 * alone, whose colours are darkened until it does. Where the picture fails, the ground is what is left.
 *
 * The source's name is the card's link and covers it. Its Add and its apps come after it in the document and lie over it.
 */
interface SourceSpotlightProps {
  source: SourceView
  href: string
  headerUrl: string
  /** The source's colour, as canonical oklch. */
  tint?: string | undefined
  /** What the source says of itself. Its own words, never translated. */
  line?: string | undefined
  eyebrow: string
  listings: readonly Listing[]
  /** The source's Add. */
  addButton: React.ReactNode
  /** The word on every app's Get. */
  getLabel: string
  /** Where an app goes. The bundle id is encoded, because feeds publish ids with characters a path must escape. */
  hrefFor: (bundleId: string) => string
  labelWords: Readonly<Record<Label, string>>
  revealLabel?: string | undefined
  /** The card leads the page, so its picture is fetched first. */
  priority?: boolean | undefined
}

const HEADER_SIZES = '(min-width: 1000px) 600px, (min-width: 740px) 46vw, 92vw'

export function SourceSpotlight(props: SourceSpotlightProps) {
  const colours = [props.tint, ...props.listings.map((listing) => listing.app.tint)]
  const ground = fourCornerGradient(colours.flatMap((colour) => tintPair(colour)?.tint ?? []))

  return (
    <article
      data-slot='source-spotlight'
      style={tintStyle(props.tint)}
      className={cn(
        // As tall as its words, and never so low that a source with one app makes a strip of its picture.
        'relative isolate grid min-h-75 grid-cols-[1fr_1.2fr] overflow-hidden rounded-4xl bg-tint text-white shadow-[0_4px_14px_oklch(0_0_0/0.07)] ring-1 ring-foreground/5 phone:min-h-0 phone:grid-cols-1 phone:rounded-3xl dark:shadow-[0_4px_14px_oklch(0_0_0/0.4)] dark:ring-foreground/9',
        'has-[[data-slot=source-spotlight-link]:focus-visible]:ring-3 has-[[data-slot=source-spotlight-link]:focus-visible]:ring-ring'
      )}
    >
      {ground === undefined ? null : (
        <span
          data-slot='source-spotlight-ground'
          aria-hidden='true'
          style={{ background: ground }}
          className='absolute inset-0 -z-1'
        />
      )}
      <div data-slot='source-spotlight-header' className='relative min-h-0 min-w-0 phone:aspect-2/1'>
        <ArtImage src={props.headerUrl} sizes={HEADER_SIZES} priority={props.priority} className='object-cover' />
      </div>
      <div
        data-slot='source-spotlight-words'
        className='grid min-w-0 grid-cols-1 content-center gap-4 bg-[linear-gradient(0deg,oklch(0_0_0/0.5),oklch(0_0_0/0.25))] p-7 phone:p-5'
      >
        <div className='flex items-center gap-3'>
          <span className='size-13 shrink-0'>
            <SourceIcon source={props.source} />
          </span>
          <div className='min-w-0 flex-1'>
            <p
              data-slot='source-spotlight-eyebrow'
              className='truncate text-callout font-semibold tracking-[0.02em] text-white/85 uppercase'
            >
              {props.eyebrow}
            </p>
            <h2
              data-slot='source-spotlight-title'
              // Smaller on a phone, where Add leaves half the card: a name of one long word would break in it.
              className='line-clamp-2 text-header font-bold break-words phone:text-title-2 desktop:text-large-title desktop:leading-8'
            >
              <IntentLink
                data-slot='source-spotlight-link'
                href={props.href}
                className='outline-none after:absolute after:inset-0'
              >
                {props.source.name}
              </IntentLink>
            </h2>
          </div>
          <div className='relative shrink-0'>{props.addButton}</div>
        </div>
        {props.line === undefined || props.line === '' ? null : (
          <p data-slot='source-spotlight-line' className='line-clamp-2 max-w-[52ch] text-body text-white/80'>
            {props.line}
          </p>
        )}
        <ul data-slot='source-spotlight-apps' aria-label={props.source.name} className='grid grid-cols-1 gap-3'>
          {props.listings.map((listing) => (
            <li key={listing.app.bundleId} className='min-w-0'>
              <Lockup
                listing={listing}
                size={48}
                tone='on-colour'
                href={props.hrefFor(listing.app.bundleId)}
                action={
                  <GetButton target={appTarget(listing, props.source.slug)} label={props.getLabel} tone='clear' />
                }
                labelWords={props.labelWords}
                revealLabel={props.revealLabel}
              />
            </li>
          ))}
        </ul>
      </div>
    </article>
  )
}
