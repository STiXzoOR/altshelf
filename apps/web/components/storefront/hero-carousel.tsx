import type { Listing } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { Ambient } from '@/components/storefront/ambient'
import { EditorialCard } from '@/components/storefront/editorial-card'

/**
 * The lead of Apps and of a category: the featured apps as editorial cards in a paged strip, over the page wash.
 *
 * The section is deliberately not positioned. The wash measures against the chrome's root, and a positioned section
 * would clip it to itself.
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
 * shows. Nothing for artwork from a flagged source, which §9 blurs wherever it appears.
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
      <Ambient artworks={props.listings.map(ambientArt)} label={props.label}>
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
      </Ambient>
    </section>
  )
}
