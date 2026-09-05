import Image from 'next/image'
import type { Listing } from '@altshelf/constants/catalog'
import { cn } from '@altshelf/ui/lib/utils'
import { FeatureCard } from '@/components/storefront/feature-card'
import { Shelf } from '@/components/storefront/shelf'
import { isOptimisableImage } from '@/lib/image-hosts'

/**
 * `apps.apple.com`'s lead on its Apps and category pages (spec §20.6): the expanded-media cards as a one-column
 * shelf paged by its dots, under the ambient glow — the first card's artwork blurred 60px at 1.5 scale behind the
 * page's top, so the ground around the hero takes the artwork's colour. The App Store's glow follows the current
 * card; this follows the first, which is what a reader sees before they page.
 *
 * `isolate`, so the glow's negative z-index stays inside this section and paints over the page ground rather than
 * behind it; the glow is clipped to the column, because at 1.5 scale the artwork would otherwise wash the sidebar.
 */
interface HeroCarouselProps {
  listings: readonly Listing[]
  /** What the strip is called, for a reader: "Featured". */
  label: string
  /** The line over each card's title, in the caller's words: the app's category, or the shelf's own word. */
  eyebrowFor: (listing: Listing) => string
  hrefFor: (bundleId: string) => string
  /** The pill's words. */
  actionLabel: string
  /** What lifts the blur on artwork from a flagged source. */
  revealLabel?: string | undefined
  /** The heading level each card's title sits at in the page's outline. */
  level?: 2 | 3 | undefined
  className?: string | undefined
}

export function HeroCarousel(props: HeroCarouselProps) {
  // The first card's artwork, else its icon — the same picture the card itself falls back to.
  const first = props.listings[0]?.app
  const glow = first?.screenshots?.[0]?.url ?? (first?.iconUrl === '' ? undefined : first?.iconUrl)

  return (
    <section data-slot='hero-carousel' aria-label={props.label} className={cn('relative isolate', props.className)}>
      {glow === undefined ? null : (
        <div
          data-slot='ambient-glow'
          aria-hidden='true'
          className='pointer-events-none absolute inset-0 -z-10 overflow-hidden'
        >
          <Image
            src={glow}
            alt=''
            fill
            sizes='100vw'
            unoptimized={!isOptimisableImage(glow)}
            className='scale-150 object-cover opacity-50 blur-3xl'
          />
        </div>
      )}
      <Shelf label={props.label} columns='shelf-cols-1' gap='shelf-gap-2.5 lg:shelf-gap-5' inset='hero' dots>
        {props.listings.map((listing) => (
          <div key={listing.app.bundleId}>
            <FeatureCard
              listing={listing}
              layout='hero'
              level={props.level ?? 2}
              eyebrow={props.eyebrowFor(listing)}
              actionLabel={props.actionLabel}
              href={props.hrefFor(listing.app.bundleId)}
              revealLabel={props.revealLabel}
            />
          </div>
        ))}
      </Shelf>
    </section>
  )
}
