import type { Listing } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { GetButton } from '@/components/storefront/get-flow'
import { Lockup } from '@/components/storefront/lockup'
import { Shelf, type ShelfWords } from '@/components/storefront/shelf'
import { appTarget } from '@/modules/storefront/get-links'

/**
 * The App Store's "Top Free" shelf (§19.6): columns of three small lockups, snapping per column.
 *
 * It is a `shelf` whose children are columns rather than cards, and the column is the unit a reader pages by: a
 * phone shows one with the edge of the next, an iPad two and a desktop three. The rows inside are ordinary lockups, a hairline between them and none under the last,
 * and a ranked shelf numbers them in reading order across the columns —
 * one, two, three down the first column, four down the second.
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

/** How many rows a column holds. The App Store's number, and a phone's screen worth of rows under a title. */
const ROWS_PER_COLUMN = 3

/** As approved: one column and the edge of the next on a phone, two and an edge on an iPad, three and more on a desktop. */
const COLUMNS =
  '[grid-auto-columns:min(86vw,340px)] tablet:shelf-cols-2 desktop:[grid-auto-columns:minmax(300px,calc((100%-56px)/3))]'
const GAP = 'shelf-gap-5 desktop:shelf-gap-7'

function columnsOf<T>(items: readonly T[]): T[][] {
  const columns: T[][] = []
  for (let index = 0; index < items.length; index += ROWS_PER_COLUMN) {
    columns.push(items.slice(index, index + ROWS_PER_COLUMN))
  }
  return columns
}

export function LockupColumns(props: LockupColumnsProps) {
  return (
    <Shelf label={props.label} words={props.shelfWords} columns={COLUMNS} gap={GAP} className={props.className}>
      {columnsOf(props.listings).map((column, columnIndex) => (
        <div key={column[0]?.app.bundleId ?? columnIndex} data-slot='lockup-column' className='grid grid-rows-3'>
          {column.map((listing, rowIndex) => (
            <Lockup
              key={listing.app.bundleId}
              listing={listing}
              size={56}
              action={<GetButton target={appTarget(listing, props.sourceSlug)} label={props.getLabel} />}
              href={props.hrefFor(listing.app.bundleId)}
              rank={props.ranked === true ? columnIndex * ROWS_PER_COLUMN + rowIndex + 1 : undefined}
              rule={rowIndex < column.length - 1}
              labelWords={props.labelWords}
              revealLabel={props.revealLabel}
            />
          ))}
        </div>
      ))}
    </Shelf>
  )
}
