'use client'

import * as React from 'react'
import { useRouter } from '@/i18n/navigation'
import { STORE_FILTERS, type StoreFilter } from '@/modules/shell/preferences'
import { storeCookie, storeFromCookies } from '@/modules/shell/store-cookie'

export { STORE_FILTERS, type StoreFilter }

/**
 * Which client's apps a reader wants to see: the browser's half of ADR 0043.
 *
 * The value is the cookie's, read through `useSyncExternalStore` so the first client render agrees with the server's
 * HTML — the server rendered the shell for every store, and the cookie's answer arrives one render later, which is
 * the cheap render and not a hydration error. Choosing a store writes the cookie and asks the server for the page
 * again, because what the page contains is the server's answer for that store; nothing is hidden in the browser.
 */
const listeners = new Set<() => void>()

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const read = (): StoreFilter => storeFromCookies(document.cookie)
const onServer = (): StoreFilter => STORE_FILTERS[0] ?? 'all'

export function useStore(): [StoreFilter, (value: StoreFilter) => void] {
  const router = useRouter()
  const store = React.useSyncExternalStore(subscribe, read, onServer)

  const setStore = React.useCallback(
    (value: StoreFilter) => {
      document.cookie = storeCookie(value, { secure: window.location.protocol === 'https:' })
      for (const listener of listeners) {
        listener()
      }
      router.refresh()
    },
    [router]
  )

  return [store, setStore]
}
