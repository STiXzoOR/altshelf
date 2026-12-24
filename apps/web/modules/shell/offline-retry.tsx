'use client'

import * as React from 'react'
import { Button } from '@altshelf/ui/components/button'

interface OfflineRetryProps {
  label: string
}

/** A weak network comes and goes. A reload for each time it comes would take the place of a link the reader pressed. */
const STEADY_MS = 1000

const reload = () => window.location.reload()

/**
 * Opens the page that was asked for. The offline page stands at that page's address, so a reload is enough.
 *
 * By itself once the network has been back for a moment, because there is nothing here to lose. The button is for a network that is slow or
 * lost beyond the device, which brings no event.
 */
export function OfflineRetry(props: OfflineRetryProps) {
  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const wait = () => {
      clearTimeout(timer)
      timer = setTimeout(reload, STEADY_MS)
    }
    const stop = () => clearTimeout(timer)
    window.addEventListener('online', wait)
    window.addEventListener('offline', stop)
    return () => {
      stop()
      window.removeEventListener('online', wait)
      window.removeEventListener('offline', stop)
    }
  }, [])

  return (
    <Button variant='outline' size='lg' className='relative after:absolute after:-inset-1' onClick={reload}>
      {props.label}
    </Button>
  )
}
