import type { Listing } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { Ambient } from '@/components/storefront/ambient'
import { EditorialCard } from '@/components/storefront/editorial-card'
import { GetButton } from '@/components/storefront/get-flow'
import type { ShelfWords } from '@/components/storefront/shelf'
import { washTop } from '@/lib/page-top'
import { tintStyle } from '@/lib/tint'
import { washArt } from '@/lib/wash-art'
import { appTarget } from '@/modules/storefront/get-links'

/**
 * The lead of Apps and of a category: the featured apps as editorial cards in a paged strip, over the page wash.
 * A category has one, as wide as the page.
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
  /** The word on each card's Get. */
  actionLabel: string
  shelfWords: ShelfWords
  /** What the dots under the strip are called as a group, and what each is: "Pages", "Page 2". */
  pagesLabel: string
  pageLabel: (page: number) => string
  /** What each label is called, in the reader's words. */
  labelWords: Readonly<Record<Label, string>>
  /** What lifts the blur on artwork from a flagged source. */
  revealLabel?: string | undefined
  /** The heading level each card's title sits at in the page's outline. */
  level?: 2 | 3 | undefined
  className?: string | undefined
}

/** The same colour as the card's own wash. Nothing for a mature app, whose card has none either. */
const washOf = ({ app }: Listing) => {
  if (app.sensitive === true) {
    return undefined
  }
  // An app without an icon and without a screenshot gives an empty address or none.
  const isLit = Boolean(washArt(app))
  return { isLit, tint: tintStyle(app.tint), top: washTop({ tint: app.tint, hasArt: isLit }) }
}

export function HeroCarousel(props: HeroCarouselProps) {
  return (
    <section data-slot='hero-carousel' aria-label={props.label} className={props.className}>
      <Ambient
        washes={props.listings.map(washOf)}
        label={props.label}
        words={props.shelfWords}
        dots={{ label: props.pagesLabel, pages: props.listings.map((_, index) => props.pageLabel(index + 1)) }}
      >
        {props.listings.map((listing, index) => (
          <div key={listing.app.bundleId}>
            <EditorialCard
              variant='expanded'
              listing={listing}
              priority={index === 0}
              // An only card has the whole width, and its words beside its pictures.
              stretch={props.listings.length === 1}
              level={props.level ?? 2}
              eyebrow={props.eyebrowFor(listing)}
              action={<GetButton target={appTarget(listing)} label={props.actionLabel} tone='clear' />}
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
