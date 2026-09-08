import type { Listing } from '@altshelf/constants/catalog'
import { AppRow } from '@/components/storefront/app-row'
import { Shelf } from '@/components/storefront/shelf'

/**
 * The App Store's "Top Free" shelf (§19.6): columns of three small lockups, snapping per column.
 *
 * It is a `shelf` whose children are columns rather than cards, and the column is the unit a reader pages by: a
 * phone shows one with the edge of the next, a tablet two, a desktop three and a wide one four, which is what
 * apps.apple.com fits at 1440. The rows inside are ordinary `app-row`s, so the store switch, the blur and the Get
 * pill behave exactly as they do in a grid, and a ranked shelf numbers them in reading order across the columns —
 * one, two, three down the first column, four down the second.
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

/**
 * The Apps dump: a 298px column on a phone and a tablet — a fixed width, so a phone shows one and 32 of the next
 * and a tablet one and 216 — then the column's share from `lg`: three at 1440, four from `2xl`.
 */
const COLUMNS = '[grid-auto-columns:298px] lg:shelf-cols-3 2xl:shelf-cols-4'

function columnsOf<T>(items: readonly T[]): T[][] {
  const columns: T[][] = []
  for (let index = 0; index < items.length; index += ROWS_PER_COLUMN) {
    columns.push(items.slice(index, index + ROWS_PER_COLUMN))
  }
  return columns
}

export function LockupColumns(props: LockupColumnsProps) {
  return (
    <Shelf label={props.label} columns={COLUMNS} className={props.className}>
      {columnsOf(props.listings).map((column, columnIndex) => (
        <div
          key={column[0]?.app.bundleId ?? columnIndex}
          data-slot='lockup-column'
          // apps.apple.com's lockup grid runs at 24px between rows; the phone's grouped cards sit closer.
          className='grid grid-rows-3 gap-y-2 lg:gap-y-6'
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
