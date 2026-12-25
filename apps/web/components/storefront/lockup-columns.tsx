import type { Listing } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { LockupStrip, type StripRow } from '@/components/storefront/lockup-strip'
import type { ShelfWords } from '@/components/storefront/shelf'
import { headerTop } from '@/lib/page-top'
import { tintPair } from '@/lib/tint'

/**
 * The App Store's "Top Free" shelf (§19.6): columns of three small lockups, snapping per column.
 *
 * It is a `shelf` whose children are columns rather than cards, and the column is the unit a reader pages by: a
 * phone shows one with the edge of the next, an iPad two and a desktop three. The rows inside are ordinary lockups, a hairline between them and none under the last,
 * and a ranked shelf numbers them in reading order across the columns —
 * one, two, three down the first column, four down the second.
 *
 * The rows are drawn by `lockup-strip.tsx`, in the browser as well, because an app is a tenth of the row that is drawn of it.
 */
interface LockupColumnsProps {
  listings: readonly Listing[]
  /** What the shelf contains, for a reader. Required, because the strip is focusable. */
  label: string
  shelfWords: ShelfWords
  /** The word on every row's Get. */
  getLabel: string
  /** The source the shelf is of, whose copies its rows install. None on the hub, where that is the recommended one. */
  sourceSlug?: string | undefined
  /** Where a row goes. The bundle id is encoded, because feeds publish ids with characters a path must escape. */
  hrefFor: (bundleId: string) => string
  /** Number the rows across the columns, as Top Charts does. */
  ranked?: boolean | undefined
  /** What each label is called, for every row. */
  labelWords: Readonly<Record<Label, string>>
  /** What lifts the blur on artwork from a flagged source. */
  revealLabel?: string | undefined
  className?: string | undefined
}

/** As approved: one column and the edge of the next on a phone, two and an edge on an iPad, three and more on a desktop. */
const COLUMNS =
  '[grid-auto-columns:min(86vw,340px)] tablet:shelf-cols-2 desktop:[grid-auto-columns:minmax(300px,calc((100%-56px)/3))]'
const GAP = 'shelf-gap-5 desktop:shelf-gap-7'

/** An app as a row draws it. A page has a hundred rows, and what they do not draw would be sent with each. */
function rowOf(listing: Listing, href: string): StripRow {
  const { screenshots, tint, beta, ...app } = listing.app

  const hasArt = app.sensitive !== true && app.iconHealthy !== false && (app.iconUrl ?? '') !== ''
  const top = headerTop({ tint, hasArt, colours: [] })

  return { listing: { app, kinds: listing.kinds }, href, ground: tintPair(tint)?.tint, top }
}

export function LockupColumns(props: LockupColumnsProps) {
  return (
    <LockupStrip
      rows={props.listings.map((listing) => rowOf(listing, props.hrefFor(listing.app.bundleId)))}
      label={props.label}
      shelfWords={props.shelfWords}
      columns={COLUMNS}
      gap={GAP}
      className={props.className}
      getLabel={props.getLabel}
      sourceSlug={props.sourceSlug}
      ranked={props.ranked}
      labelWords={props.labelWords}
      revealLabel={props.revealLabel}
    />
  )
}
