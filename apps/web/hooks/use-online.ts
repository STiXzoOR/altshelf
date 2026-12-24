'use client'

import * as React from 'react'

const subscribe = (listener: () => void): (() => void) => {
  window.addEventListener('online', listener)
  window.addEventListener('offline', listener)
  return () => {
    window.removeEventListener('online', listener)
    window.removeEventListener('offline', listener)
  }
}

const read = (): boolean => navigator.onLine

const onServer = (): boolean => true

/**
 * Whether the device has a network, as far as the browser knows: a Wi-Fi that leads nowhere counts as one.
 *
 * `true` in the server's markup and while it hydrates, so a page kept for later says nothing until it knows.
 */
export function useOnline(): boolean {
  return React.useSyncExternalStore(subscribe, read, onServer)
}
