'use client'

import * as React from 'react'
import { useParams, usePathname } from 'next/navigation'

/**
 * What a page tells the service worker (`app/sw.ts`) about the pages it keeps.
 *
 * The worker sees a document when the browser opens one. It does not see the first page of a first visit, which came
 * before it, nor a page the router brought, which came in parts. So the page asks for those itself.
 */
function tell(message: object): void {
  if (!('serviceWorker' in navigator)) {
    return
  }
  const workers = navigator.serviceWorker
  if (workers.controller === null) {
    // It never answers where there is no worker, and nothing waits for it.
    void workers.ready.then((registration) => registration.active?.postMessage(message))
    return
  }
  workers.controller.postMessage(message)
}

/** Has every kept page dropped, because each was the old store's. Call it once the new store's cookie is written. */
export function forgetPages(): void {
  tell({ type: 'FORGET_PAGES' })
}

/** `no-cache`, so the browser's own cache asks the site whether its copy is still the page. */
function keepPage(): void {
  if (navigator.onLine) {
    const page = window.location.pathname + window.location.search
    tell({ type: 'CACHE_URLS', payload: { urlsToCache: [[page, { cache: 'no-cache' }]] } })
  }
}

const wasServedByWorker = (): boolean => 'serviceWorker' in navigator && navigator.serviceWorker.controller !== null

/**
 * Has the page the reader is on kept, for each page and each store.
 *
 * Serwist's provider can do it (`cacheOnNavigation`), for every change of the address. Search writes one per letter, and
 * each would be a page rendered and kept.
 */
export function KeepPage() {
  const pathname = usePathname()
  // The path's own store, which changes once the new store's page is here.
  const store = useParams<{ store?: string }>()?.store
  const isFirst = React.useRef(true)

  React.useEffect(() => {
    const isKeptAlready = isFirst.current && wasServedByWorker()
    isFirst.current = false
    if (!isKeptAlready) {
      keepPage()
    }
  }, [pathname, store])

  return null
}
