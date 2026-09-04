'use client'

import { Button } from '@altshelf/ui/components/button'
import { EmptyState } from '@/components/storefront/empty-state'

/**
 * What a reader sees when a storefront cannot be read.
 *
 * It says nothing about why. The reasons are a database that is unreachable and a feed the last run could not
 * parse, and neither is something a visitor can act on — constraint 11 also keeps the technical detail off the
 * screen. Retrying is the one useful thing on offer, so it is the only thing here.
 */
interface StorefrontErrorProps {
  reset: () => void
}

export default function StorefrontError(props: StorefrontErrorProps) {
  return (
    <div className='mx-auto max-w-7xl px-4 py-16 lg:px-10'>
      <EmptyState title='This storefront is not available' body='Something went wrong on our side. Try again.' />
      <div className='mt-6 flex justify-center'>
        <Button onClick={props.reset}>Try again</Button>
      </div>
    </div>
  )
}
