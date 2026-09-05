import type { Listing } from '@altshelf/constants/catalog'
import { ItemGroup } from '@altshelf/ui/components/item'
import { cn } from '@altshelf/ui/lib/utils'
import { AppRow } from '@/components/storefront/app-row'
import { EmptyState } from '@/components/storefront/empty-state'

/**
 * What a search matched.
 *
 * The count is a live region because filtering a list is otherwise silent: the rows change and a reader using a
 * screen reader has pressed a control that appears to do nothing (§7.11).
 *
 * `pending` dims the list rather than emptying it. Without that every keystroke clears the page and the layout
 * jumps, which is the thing `keepPreviousData` exists to prevent — so the component has to be able to show the
 * previous results while the next query is in flight.
 */
interface SearchResultsProps {
  results: readonly Listing[]
  /** How many matched in total, already worded and pluralised by the caller. */
  countLabel: string
  /** The Get control's words, for every row. */
  getLabel: string
  emptyTitle: string
  emptyBody: string
  /** What lifts the blur on artwork from a flagged source. */
  revealLabel: string
  pending?: boolean
  className?: string | undefined
}

export function SearchResults(props: SearchResultsProps) {
  return (
    <div data-slot='search-results' className={cn('flex flex-col gap-3', props.className)}>
      <p role='status' aria-live='polite' className='text-sm text-muted-foreground'>
        {props.countLabel}
      </p>

      {props.results.length === 0 ? (
        <EmptyState title={props.emptyTitle} body={props.emptyBody} />
      ) : (
        <ItemGroup
          data-slot='search-results-list'
          data-pending={props.pending === true ? 'true' : undefined}
          // §19.3's lockup grid: grouped rows in one column on a phone, bare lockups in two, three and four columns.
          className={cn(
            'grid gap-2 transition-opacity sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-6 2xl:grid-cols-4',
            props.pending === true && 'opacity-60'
          )}
        >
          {props.results.map((listing) => (
            // `min-w-0`: the grid's implicit column sizes to this item's minimum, and a row's minimum is its
            // longest unbroken line — without it the rows run past a phone's edge and the Get pills with them.
            <div key={listing.app.bundleId} role='listitem' className='min-w-0'>
              <AppRow
                listing={listing}
                label={props.getLabel}
                href={`/apps/${encodeURIComponent(listing.app.bundleId)}`}
                revealLabel={props.revealLabel}
              />
            </div>
          ))}
        </ItemGroup>
      )}
    </div>
  )
}
