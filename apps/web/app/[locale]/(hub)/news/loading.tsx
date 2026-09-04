import { Skeleton } from '@altshelf/ui/components/skeleton'

/** The static shell of the news page before its title arrives: the title's block, then the grid of cards. */
export default function Loading() {
  return (
    <div data-slot='news-loading' className='mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-10'>
      <div className='flex flex-col gap-3'>
        <Skeleton className='h-9 w-32 lg:h-12' />
        <Skeleton className='h-4 w-full max-w-lg' />
      </div>
      <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6'>
        {[0, 1, 2, 3, 4, 5].map((card) => (
          <Skeleton key={card} className='aspect-3/4 w-full rounded-3xl' />
        ))}
      </div>
    </div>
  )
}
