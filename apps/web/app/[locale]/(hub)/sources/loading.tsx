import { Skeleton } from '@altshelf/ui/components/skeleton'

/**
 * The static shell of the directory before its title arrives: the title's block, then the grid of cards in the
 * geometry of §19.3 so nothing jumps when the page does.
 */
export default function Loading() {
  return (
    <div
      data-slot='sources-loading'
      className='mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-10'
    >
      <div className='flex flex-col gap-3'>
        <Skeleton className='h-9 w-40 lg:h-12' />
        <Skeleton className='h-4 w-full max-w-lg' />
      </div>
      <div className='flex items-center justify-between gap-3'>
        <Skeleton className='h-9 w-full max-w-md rounded-lg' />
        <Skeleton className='h-4 w-20' />
      </div>
      <div className='grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5 xl:grid-cols-5'>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((card) => (
          <Skeleton key={card} className='aspect-[4/5] w-full rounded-3xl' />
        ))}
      </div>
    </div>
  )
}
