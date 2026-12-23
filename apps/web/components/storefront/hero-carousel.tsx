import type { Listing } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { EditorialCard } from '@/components/storefront/editorial-card'
import { HeroStrip } from '@/components/storefront/hero-strip'

/**
 * `apps.apple.com`'s lead on its Apps and grouping pages (spec §20.6): the expanded-media cards as a one-column
 * shelf paged by its dots, and the ambient background behind the page's top — one layer per card, the current
 * card's showing — which `ambient-background` explains.
 *
 * The section is deliberately not positioned: the background measures itself against the chrome's `main`, so it
 * lands at the column's top and runs the page's height rather than being clipped to this section, which is where
 * the grey slab under a source's Featured card came from.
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
  /** What each label is called, in the reader's words. */
  labelWords: Readonly<Record<Label, string>>
  /** What lifts the blur on artwork from a flagged source. */
  revealLabel?: string | undefined
  /** The heading level each card's title sits at in the page's outline. */
  level?: 2 | 3 | undefined
  className?: string | undefined
}

/**
 * The picture a card's layer is painted from: its first screenshot, else its icon — the same picture the card
 * shows. Nothing for artwork from a flagged source: §9 blurs it wherever it appears, and the overlay layer is not
 * blurred.
 */
function ambientArt(listing: Listing): string | undefined {
  const app = listing.app
  if (app.sensitive === true) {
    return undefined
  }

  return app.screenshots?.[0]?.url ?? (app.iconUrl === '' ? undefined : app.iconUrl)
}

export function HeroCarousel(props: HeroCarouselProps) {
  return (
    <section data-slot='hero-carousel' aria-label={props.label} className={props.className}>
      <HeroStrip artworks={props.listings.map(ambientArt)} label={props.label}>
        {props.listings.map((listing, index) => (
          <div key={listing.app.bundleId}>
            <EditorialCard
              variant='expanded'
              listing={listing}
              priority={index === 0}
              level={props.level ?? 2}
              eyebrow={props.eyebrowFor(listing)}
              pill={props.actionLabel}
              labelWords={props.labelWords}
              href={props.hrefFor(listing.app.bundleId)}
              revealLabel={props.revealLabel}
            />
          </div>
        ))}
      </HeroStrip>
    </section>
  )
}
