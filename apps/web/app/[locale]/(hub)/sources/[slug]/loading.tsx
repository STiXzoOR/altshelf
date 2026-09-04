import { Skeleton } from '@altshelf/ui/components/skeleton'

/**
 * The static shell every page in this tree prerenders as: the hero's block in the geometry of §19.3, then a shelf
 * of cards, so nothing jumps when the source arrives.
 *
 * `cacheComponents` is on, so reading `params` is request-time work and a page that does it without a boundary
 * above it cannot be prerendered at all — the build says so rather than shipping a slow page quietly. This file is
 * that boundary: Next wraps the segment in `Suspense` with it, the shell goes out at once, and the source's own
 * data streams in behind it under its cache tag (§7.2).
 */
export default function Loading() {
  return (
    <div data-slot='storefront-loading'>
      <div className='bg-muted'>
        <div className='mx-auto flex max-w-7xl flex-col gap-6 px-4 pt-14 pb-6 sm:px-6 lg:flex-row lg:items-end lg:gap-8 lg:px-10 lg:pt-20 lg:pb-10'>
          <Skeleton className='size-24 shrink-0 rounded-full bg-background/60 sm:size-32 lg:size-48' />
          <div className='flex min-w-0 flex-1 flex-col gap-3'>
            <Skeleton className='h-9 w-56 max-w-full bg-background/60 lg:h-12' />
            <Skeleton className='h-5 w-72 max-w-full bg-background/60' />
            <Skeleton className='h-4 w-40 max-w-full bg-background/60' />
            <div className='mt-2 flex gap-3'>
              <Skeleton className='h-8 w-32 rounded-full bg-background/60' />
              <Skeleton className='size-8 rounded-full bg-background/60' />
            </div>
          </div>
        </div>
      </div>
      <div className='mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-10 lg:py-8'>
        <Skeleton className='h-8 w-64 rounded-full' />
        <div className='flex gap-4 overflow-hidden'>
          {[0, 1, 2].map((card) => (
            <Skeleton key={card} className='aspect-[3/4] w-11/12 shrink-0 rounded-3xl sm:w-1/2 lg:w-1/3' />
          ))}
        </div>
        <div className='grid gap-2 sm:grid-cols-2 sm:gap-x-6 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-6'>
          {[0, 1, 2, 3, 4, 5].map((row) => (
            <Skeleton key={row} className='h-20 rounded-2xl' />
          ))}
        </div>
      </div>
    </div>
  )
}
