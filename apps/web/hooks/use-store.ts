'use client'

import * as React from 'react'
import { useParams } from 'next/navigation'
import { useRouter } from '@/i18n/navigation'
import { forgetPages } from '@/modules/shell/kept-pages'
import { STORE_FILTERS, type StoreFilter } from '@/modules/shell/preferences'
import { storeCookie, storeFromCookies, storeOf } from '@/modules/shell/store-cookie'
import { rememberOpener } from '@/modules/shell/switch-focus'

export { STORE_FILTERS, type StoreFilter }

/**
 * Which client's apps a reader wants to see: the browser's half of ADR 0043.
 *
 * The value is the cookie's, read through `useSyncExternalStore` so the first client render agrees with the server's
 * HTML — the server cannot read a cookie into a page the edge keeps, and the cookie's answer arrives one render later, which is
 * the cheap render and not a hydration error. Choosing a store writes the cookie and asks the server for the page
 * again: the cookie decides at the edge which store's page the same address means (ADR 0048), so the answer is another
 * page. The refresh also empties the router's cache, or a link prefetched before the choice would open the old store.
 */
const listeners = new Set<() => void>()

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const read = (): StoreFilter => storeFromCookies(document.cookie)

/**
 * The reader's store, and a way to change it.
 *
 * `known` is the store in the path the server rendered at. There is no `document.cookie` on the server, so
 * without it the server snapshot answered "every store" while the page it is inside was already the reader's
 * own — and an island keyed on the store then looked up a different query from the one the server prepared, so the
 * markup a reader was sent said "Nothing matched" (found on production, 2026-09-08). A caller that does not pass it gets
 * the path's own, so the sidebar's "for PAL" is in the markup too.
 */
export function useStore(known?: StoreFilter): [StoreFilter, (value: StoreFilter) => void] {
  const router = useRouter()
  const segment = useParams<{ store?: string }>()?.store
  const onServer = React.useCallback((): StoreFilter => known ?? storeOf(segment), [known, segment])
  const store = React.useSyncExternalStore(subscribe, read, onServer)

  const setStore = React.useCallback(
    (value: StoreFilter) => {
      rememberOpener()
      document.cookie = storeCookie(value, { secure: window.location.protocol === 'https:' })
      forgetPages()
      for (const listener of listeners) {
        listener()
      }
      router.refresh()
    },
    [router]
  )

  return [store, setStore]
}
