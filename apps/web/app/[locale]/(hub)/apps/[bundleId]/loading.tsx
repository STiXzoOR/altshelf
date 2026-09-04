import { Skeleton } from '@altshelf/ui/components/skeleton'

/**
 * The static shell every canonical app page prerenders as.
 *
 * `cacheComponents` is on, so reading `params` is request-time work and a page that does it without a boundary
 * above it cannot be prerendered at all — the build says so rather than shipping a slow page quietly. This file is
 * that boundary: Next wraps the segment in `Suspense` with it, the shell goes out at once, and the app's own data
 * streams in behind it under its cache tags (§7.2).
 */
export default function Loading() {
  return (
    <div data-slot='app-loading' className='mx-auto max-w-7xl px-4 py-6 lg:px-10 lg:py-10'>
      <div className='flex items-start gap-4'>
        <Skeleton className='size-16 shrink-0 rounded-2xl lg:size-20' />
        <div className='flex min-w-0 flex-1 flex-col gap-3'>
          <Skeleton className='h-8 w-56 max-w-full' />
          <Skeleton className='h-4 w-72 max-w-full' />
        </div>
      </div>
      <Skeleton className='mt-8 h-20 w-full rounded-2xl' />
      <div className='mt-8 flex flex-col gap-3'>
        {[0, 1, 2].map((row) => (
          <Skeleton key={row} className='h-16 w-full rounded-2xl' />
        ))}
      </div>
    </div>
  )
}
