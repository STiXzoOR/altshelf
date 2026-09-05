import { Skeleton } from '@altshelf/ui/components/skeleton'

/**
 * What a page holds while it loads (§19.9): its own layout, in the geometry of §19.3, so nothing jumps when the
 * page arrives. Two shapes cover every route — a page that opens with a hero, and a page that opens with a title
 * over a grid — and each `loading.tsx` is one line naming which.
 *
 * No words, no provider: a loading file streams before anything else and cannot depend on either.
 */
interface HeroSkeletonProps {
  /** An app's tile is the iOS mask; a source's is round (§19.6). */
  tile: 'app' | 'source'
  /** What follows the hero: an app's ribbon and screenshots, or a source's shelf of cards. */
  then: 'screenshots' | 'shelf'
}

interface TitleSkeletonProps {
  lede?: boolean
  /** A control beside the title — the search field on the lists that have one. */
  trailing?: boolean
  grid: 'lockups' | 'cards' | 'charts' | 'rows'
}

/** The grids, in the classes the pages themselves use, so the skeleton and the page share every breakpoint. */
const GRIDS = {
  lockups: {
    className: 'grid gap-2 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-6',
    cell: 'h-20 rounded-2xl',
    count: 6
  },
  cards: {
    className: 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6',
    cell: 'aspect-3/4 w-full rounded-3xl',
    count: 6
  },
  charts: {
    className: 'grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5 xl:grid-cols-5',
    cell: 'aspect-4/5 w-full rounded-3xl',
    count: 8
  },
  rows: {
    className: 'flex flex-col gap-3 lg:max-w-4xl',
    cell: 'h-24 w-full rounded-2xl',
    count: 4
  }
} as const

export function HeroSkeleton(props: HeroSkeletonProps) {
  return (
    <div data-slot='loading-hero'>
      <div className='bg-muted'>
        <div className='mx-auto flex max-w-7xl flex-col gap-6 px-4 pt-14 pb-6 sm:px-6 lg:flex-row lg:items-end lg:gap-8 lg:px-10 lg:pt-20 lg:pb-10'>
          <Skeleton
            className={
              props.tile === 'app'
                ? 'size-32 shrink-0 rounded-icon bg-background/60 lg:size-48'
                : 'size-24 shrink-0 rounded-full bg-background/60 sm:size-32 lg:size-48'
            }
          />
          <div className='flex min-w-0 flex-1 flex-col gap-3'>
            <Skeleton className='h-9 w-56 max-w-full bg-background/60 lg:h-12' />
            <Skeleton className='h-5 w-72 max-w-full bg-background/60' />
            <Skeleton className='h-4 w-44 max-w-full bg-background/60' />
            <div className='mt-2 flex gap-3'>
              <Skeleton className='h-8 w-24 rounded-full bg-background/60' />
              <Skeleton className='size-8 rounded-full bg-background/60' />
            </div>
          </div>
        </div>
      </div>
      <div className='mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-10 lg:py-8'>
        {props.then === 'screenshots' ? (
          <>
            <div className='flex gap-8 overflow-hidden border-b border-border/60 pb-6'>
              {[0, 1, 2, 3].map((fact) => (
                <div key={fact} className='flex flex-col items-center gap-2'>
                  <Skeleton className='h-3 w-12' />
                  <Skeleton className='h-5 w-16' />
                </div>
              ))}
            </div>
            <div className='flex gap-4 overflow-hidden'>
              {[0, 1, 2].map((shot) => (
                <Skeleton key={shot} className='aspect-9/19.5 w-36 shrink-0 rounded-xl lg:w-64 lg:rounded-2xl' />
              ))}
            </div>
          </>
        ) : (
          <>
            <Skeleton className='h-8 w-64 rounded-full' />
            <div className='grid grid-flow-col overflow-hidden shelf-cols-1 shelf-gap-4 sm:shelf-cols-2 sm:shelf-gap-6 lg:shelf-cols-3'>
              {[0, 1, 2].map((card) => (
                <Skeleton key={card} className='aspect-3/4 rounded-3xl' />
              ))}
            </div>
            <div className={GRIDS.lockups.className}>
              {[0, 1, 2, 3, 4, 5].map((row) => (
                <Skeleton key={row} className={GRIDS.lockups.cell} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export function TitleSkeleton(props: TitleSkeletonProps) {
  const grid = GRIDS[props.grid]

  return (
    <div
      data-slot='loading-title'
      className='mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-10'
    >
      <div className='flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between'>
        <div className='flex flex-col gap-3'>
          <Skeleton className='h-9 w-40 lg:h-8' />
          {props.lede === true ? <Skeleton className='h-4 w-72 max-w-full' /> : null}
        </div>
        {props.trailing === true ? <Skeleton className='h-9 w-full rounded-lg lg:w-80' /> : null}
      </div>
      {props.grid === 'charts' ? (
        <div className='flex items-center justify-between gap-3'>
          <Skeleton className='h-9 w-full max-w-md rounded-lg' />
          <Skeleton className='h-4 w-20' />
        </div>
      ) : null}
      {props.grid === 'rows' ? <Skeleton className='h-20 rounded-2xl lg:max-w-md' /> : null}
      <div className={grid.className}>
        {Array.from({ length: grid.count }, (_, cell) => (
          <Skeleton key={cell} className={grid.cell} />
        ))}
      </div>
    </div>
  )
}
