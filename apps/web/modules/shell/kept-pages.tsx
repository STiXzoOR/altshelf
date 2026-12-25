'use client'

import * as React from 'react'
import { useParams, usePathname, useSearchParams } from 'next/navigation'
import { useLocale } from 'next-intl'
import { useRouter } from '@/i18n/navigation'
import { withoutLocale } from '@/i18n/paths'
import { settleLanguage, wasLedHere } from '@/modules/shell/language-memory'
import { storeFromCookies } from '@/modules/shell/store-cookie'
import { onStoreChosenElsewhere, settleStore } from '@/modules/shell/store-memory'
import { whenNotTyping } from '@/modules/shell/typing'

/**
 * What a page tells the service worker (`app/sw.ts`) about the pages it keeps.
 *
 * The worker sees a document when the browser opens one. It does not see the first page of a first visit, which came
 * before it, nor a page the router brought, which came in parts. So the page asks for those itself.
 */
export function tell(message: object): void {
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

/** The addresses kept in this visit, for the store it is in. Each is asked for once, however often it is seen. */
const addresses = new Set<string>()

/** Has every kept page dropped, because each was the old store's. Call it once the new store's cookie is written. */
export function forgetPages(): void {
  addresses.clear()
  tell({ type: 'FORGET_PAGES' })
}

const addressNow = (): string => window.location.pathname + window.location.search

/** `no-cache`, so the browser's own cache asks the site whether its copy is still the page. */
function keepPage(): void {
  const page = addressNow()
  if (navigator.onLine && !addresses.has(page)) {
    addresses.add(page)
    tell({ type: 'CACHE_URLS', payload: { urlsToCache: [[page, { cache: 'no-cache' }]] } })
  }
}

const wasServedByWorker = (): boolean => 'serviceWorker' in navigator && navigator.serviceWorker.controller !== null

/** The address that was last asked for again, for as long as the tab has no page of the reader's store. */
const ASKED_AGAIN = 'altshelf-asked-again'

/**
 * Whether a page may be asked for again: once. Without an answer the router opens the address as a new document, and
 * only a note that outlives the document stops that one from asking too.
 */
function mayAskAgain(): boolean {
  try {
    if (sessionStorage.getItem(ASKED_AGAIN) === addressNow()) {
      return false
    }
    sessionStorage.setItem(ASKED_AGAIN, addressNow())
    return true
  } catch {
    return false
  }
}

function forgetAsking(): void {
  try {
    sessionStorage.removeItem(ASKED_AGAIN)
  } catch {
    // Refused, so there is no note either.
  }
}

let isVisitBegun = false

interface KeepPageProps {
  /** The page that stands in for one that is not there. It is not that page, and is not kept as it. */
  isOfflinePage?: boolean | undefined
}

interface FirstPage {
  store: string | undefined
  isOfflinePage: boolean
}

/**
 * What the first page of a visit finds out about the reader's store. Answers whether the page has to be asked for
 * again, because it came for another store.
 *
 * The page's own store is compared whatever the cookie and the record say. Of several tabs opened at once, the first to
 * run settles both, and the others were asked for before it did. The offline page is every store's and is left alone:
 * asked for again without an answer, it would come back as a new document and ask again, without end.
 */
function beginVisit(first: FirstPage): boolean {
  isVisitBegun = true

  const isChanged = settleStore() === 'changed'
  if (isChanged) {
    forgetPages()
  }
  if (first.isOfflinePage) {
    return false
  }

  const isOtherStores =
    navigator.onLine && first.store !== undefined && first.store !== storeFromCookies(document.cookie)
  if (isOtherStores && !isChanged) {
    // Itself alone: the others are the reader's.
    tell({ type: 'FORGET_PAGES', page: addressNow() })
  }
  if (!isOtherStores && !isChanged && wasServedByWorker()) {
    addresses.add(addressNow())
  }

  return isOtherStores
}

function Keeper(props: KeepPageProps) {
  const router = useRouter()
  const locale = useLocale()
  const isOfflinePage = props.isOfflinePage === true
  const pathname = usePathname()
  // The path's own store, which changes once the new store's page is here.
  const store = useParams<{ store?: string }>()?.store
  // Null outside the app router, whatever its type says.
  const page = useSearchParams()?.get('page') ?? null
  const seen = React.useRef<string>(undefined)

  React.useEffect(
    () =>
      onStoreChosenElsewhere(() => {
        // The other tab has told the worker. This one has only its own list to drop.
        addresses.clear()
        whenNotTyping(() => {
          // Without an answer the router would open the address as a new document, and lose the page the reader has.
          if (navigator.onLine && !isOfflinePage) {
            router.refresh()
          }
        })
      }),
    [router, isOfflinePage]
  )

  React.useEffect(() => {
    const place = `${store} ${pathname}`
    // The page number went and a search is left: that is its first letter, or its next.
    const isSearch = seen.current === place && page === null && window.location.search !== ''
    seen.current = place

    if (!isVisitBegun) {
      const chosen = settleLanguage()
      const isOtherStores = beginVisit({ store, isOfflinePage })
      if (chosen !== undefined && chosen !== locale && !isOfflinePage && navigator.onLine && wasLedHere()) {
        // The cookie had ended, so the site went by the browser. The page in their language comes in their store, too.
        const here = window.location
        router.replace(`${withoutLocale(here.pathname)}${here.search}${here.hash}`, { locale: chosen })
        return
      }
      if (isOtherStores) {
        if (mayAskAgain()) {
          router.refresh()
        }
        return
      }
    }
    if (!isOfflinePage && store === storeFromCookies(document.cookie)) {
      forgetAsking()
    }
    if (!isSearch && !isOfflinePage) {
      keepPage()
    }
  }, [router, locale, pathname, store, page, isOfflinePage])

  return null
}

/**
 * Has the page the reader is on kept, for each page and each store, and settles the store once for each visit.
 *
 * Serwist's provider can do the first (`cacheOnNavigation`), for every change of the address. Search writes one per
 * letter, and each would be a page rendered and kept. The number of a list's page is the one part of a query that counts.
 *
 * It reads the address, so it is under a boundary of its own: without one every page around it would be left out of the
 * markup the server sends.
 */
export function KeepPage(props: KeepPageProps) {
  return (
    <React.Suspense fallback={null}>
      <Keeper {...props} />
    </React.Suspense>
  )
}
