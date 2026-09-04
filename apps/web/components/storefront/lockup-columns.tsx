import type { Listing } from '@altshelf/constants/catalog'
import { cn } from '@altshelf/ui/lib/utils'
import { AppRow } from '@/components/storefront/app-row'
import { Shelf } from '@/components/storefront/shelf'

/**
 * The App Store's "Top Free" shelf (§19.6): columns of three small lockups, snapping per column.
 *
 * It is a `shelf` whose children are columns rather than cards, and the column is the unit a reader pages by: a
 * phone shows one with the edge of the next, a desktop three. The rows inside are ordinary `app-row`s, so the
 * store switch, the blur and the Get pill behave exactly as they do in a grid, and a ranked shelf numbers them in
 * reading order across the columns — one, two, three down the first column, four down the second.
 */
interface LockupColumnsProps {
  listings: readonly Listing[]
  /** What the shelf contains, for a reader. Required, because the strip is focusable. */
  label: string
  /** The Get control's words, for every row. */
  getLabel: string
  /** Where a row goes. The bundle id is encoded, because feeds publish ids with characters a path must escape. */
  hrefFor: (bundleId: string) => string
  /** Number the rows across the columns, as Top Charts does. */
  ranked?: boolean | undefined
  /** The word for a pre-release build. */
  betaLabel?: string | undefined
  /** What lifts the blur on artwork from a flagged source. */
  revealLabel?: string | undefined
  className?: string | undefined
}

/** How many rows a column holds. The App Store's number, and a phone's screen worth of rows under a title. */
const ROWS_PER_COLUMN = 3

function columnsOf<T>(items: readonly T[]): T[][] {
  const columns: T[][] = []
  for (let index = 0; index < items.length; index += ROWS_PER_COLUMN) {
    columns.push(items.slice(index, index + ROWS_PER_COLUMN))
  }
  return columns
}

export function LockupColumns(props: LockupColumnsProps) {
  return (
    <Shelf label={props.label} className={cn(props.className)}>
      {columnsOf(props.listings).map((column, columnIndex) => (
        <div
          key={column[0]?.app.bundleId ?? columnIndex}
          data-slot='lockup-column'
          className='grid w-11/12 shrink-0 snap-start grid-rows-3 gap-y-2 sm:w-80 lg:gap-y-4'
        >
          {column.map((listing, rowIndex) => (
            <AppRow
              key={listing.app.bundleId}
              listing={listing}
              label={props.getLabel}
              href={props.hrefFor(listing.app.bundleId)}
              rank={props.ranked === true ? columnIndex * ROWS_PER_COLUMN + rowIndex + 1 : undefined}
              betaLabel={props.betaLabel}
              {...(props.revealLabel === undefined ? {} : { revealLabel: props.revealLabel })}
            />
          ))}
        </div>
      ))}
    </Shelf>
  )
}
