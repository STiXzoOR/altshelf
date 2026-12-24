import type { Listing } from '@altshelf/constants/catalog'
import type { Label } from '@altshelf/constants/labels'
import { Button } from '@altshelf/ui/components/button'
import { cn } from '@altshelf/ui/lib/utils'
import { EmptyState } from '@/components/storefront/empty-state'
import { SearchCard } from '@/components/storefront/search-card'

interface SearchResultsProps {
  results: readonly Listing[]
  /** For a screen reader alone: the App Store shows no count over its results, and neither does this. */
  countLabel: string
  getLabel: string
  emptyTitle: string
  emptyBody: string
  /** What each label is called, for every card. */
  labelWords: Readonly<Record<Label, string>>
  revealLabel: string
  pending?: boolean
  /** The way to the rest, when the first page was not the whole answer. */
  more?: { label: string; pending: boolean; onMore: () => void }
  className?: string | undefined
}

/**
 * The results as `apps.apple.com`'s search page (spec §20.8): a grid of search cards, one column below lg and three
 * from it at its 24 × 20, 16 under the title box from lg and 8 below it, and a pill for the rest under the grid.
 */
export function SearchResults(props: SearchResultsProps) {
  return (
    <div data-slot='search-results' className={cn('flex flex-col gap-6 pt-2 lg:pt-4', props.className)}>
      <p role='status' aria-live='polite' className='sr-only'>
        {props.countLabel}
      </p>

      {props.results.length === 0 ? (
        <EmptyState title={props.emptyTitle} body={props.emptyBody} />
      ) : (
        <ul
          data-slot='search-results-list'
          data-pending={props.pending === true ? 'true' : undefined}
          className={cn(
            'grid grid-cols-1 gap-y-6 transition-opacity lg:grid-cols-3 lg:gap-x-5',
            props.pending === true && 'opacity-60'
          )}
        >
          {props.results.map((listing) => (
            // `min-w-0`: the grid's column sizes to its item's minimum, and a card's minimum is its longest unbroken
            // line — without it the cards run past a phone's edge and the View pills with them.
            <li key={listing.app.bundleId} className='min-w-0'>
              <SearchCard
                listing={listing}
                label={props.getLabel}
                href={`/apps/${encodeURIComponent(listing.app.bundleId)}`}
                labelWords={props.labelWords}
                revealLabel={props.revealLabel}
              />
            </li>
          ))}
        </ul>
      )}

      {props.more === undefined ? null : (
        <div data-slot='search-results-more' className='flex justify-center'>
          <Button variant='pill' size='pill' disabled={props.more.pending} onClick={props.more.onMore}>
            {props.more.label}
          </Button>
        </div>
      )}
    </div>
  )
}
