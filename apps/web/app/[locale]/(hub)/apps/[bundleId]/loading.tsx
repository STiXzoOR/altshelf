import { Skeleton } from '@altshelf/ui/components/skeleton'

/**
 * The static shell every canonical app page prerenders as: the hero's block, then the ribbon and a row of
 * screenshots, in the geometry of §19.3 so nothing jumps when the page arrives.
 *
 * `cacheComponents` is on, so reading `params` is request-time work and a page that does it without a boundary
 * above it cannot be prerendered at all — the build says so rather than shipping a slow page quietly. This file is
 * that boundary: Next wraps the segment in `Suspense` with it, the shell goes out at once, and the app's own data
 * streams in behind it under its cache tags (§7.2).
 */
export default function Loading() {
  return (
    <div data-slot='app-loading'>
      <div className='bg-muted'>
        <div className='mx-auto flex max-w-7xl flex-col gap-6 px-4 pt-14 pb-6 sm:px-6 lg:flex-row lg:items-end lg:gap-8 lg:px-10 lg:pt-20 lg:pb-10'>
          <Skeleton className='size-32 shrink-0 rounded-icon bg-background/60 lg:size-48' />
          <div className='flex min-w-0 flex-1 flex-col gap-3'>
            <Skeleton className='h-9 w-56 max-w-full bg-background/60 lg:h-12' />
            <Skeleton className='h-5 w-72 max-w-full bg-background/60' />
            <Skeleton className='h-4 w-48 max-w-full bg-background/60' />
            <div className='mt-2 flex gap-3'>
              <Skeleton className='h-8 w-20 rounded-full bg-background/60' />
              <Skeleton className='size-8 rounded-full bg-background/60' />
            </div>
          </div>
        </div>
      </div>
      <div className='mx-auto flex max-w-7xl flex-col gap-8 px-4 py-6 sm:px-6 lg:px-10 lg:py-8'>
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
            <Skeleton key={shot} className='aspect-[9/19.5] w-36 shrink-0 rounded-xl lg:w-64 lg:rounded-2xl' />
          ))}
        </div>
      </div>
    </div>
  )
}
