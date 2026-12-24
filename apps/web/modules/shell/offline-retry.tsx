'use client'

import * as React from 'react'
import { Button } from '@altshelf/ui/components/button'

interface OfflineRetryProps {
  label: string
}

const reload = () => window.location.reload()

/**
 * Opens the page that was asked for. The offline page stands at that page's address, so a reload is enough.
 *
 * By itself once the network is back, because there is nothing here to lose. The button is for a network that is slow or
 * lost beyond the device, which brings no event.
 */
export function OfflineRetry(props: OfflineRetryProps) {
  React.useEffect(() => {
    window.addEventListener('online', reload)
    return () => window.removeEventListener('online', reload)
  }, [])

  return (
    <Button variant='outline' size='lg' className='relative after:absolute after:-inset-1' onClick={reload}>
      {props.label}
    </Button>
  )
}
