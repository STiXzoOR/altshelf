import { STORE_FILTERS, type StoreFilter } from '@/modules/shell/preferences'
import { STORE_COOKIE, storeCookie, storeFromCookies, storeNamedIn, storeOf } from '@/modules/shell/store-cookie'

/**
 * The reader's store, held twice in the browser.
 *
 * The cookie is what the site reads. Safari ends one that a script wrote after seven days, so the store is recorded in
 * the browser's storage as well, and a visit without the cookie writes it back (ADR 0048). The record is also the store
 * the kept pages are of, because both change with a switch.
 */
const RECORD = STORE_COOKIE

/** Who shows the store, and is told when it is another. */
const listeners = new Set<() => void>()

export function subscribeToStore(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function announce(): void {
  for (const listener of listeners) {
    listener()
  }
}

/**
 * What another tab has chosen, until the cookie says the same here. WebKit tells a tab of the record some milliseconds
 * before the tab can read the cookie, and of the cookie it tells nothing: read then, it is the old store's for good.
 */
let heard: StoreFilter | undefined
let forgetting: ReturnType<typeof setTimeout> | undefined

/** The cookie comes in milliseconds. One that has not come by now was refused, and the site answers for the cookie. */
const COOKIE_COMES_MS = 5000

function hear(store: StoreFilter | undefined): void {
  clearTimeout(forgetting)
  heard = store
  if (store !== undefined) {
    forgetting = setTimeout(() => {
      const shown = readStore()
      heard = undefined
      if (readStore() !== shown) {
        announce()
      }
    }, COOKIE_COMES_MS)
  }
}

/** The reader's store: the cookie's, or one that was just chosen in another tab. */
export function readStore(): StoreFilter {
  const named = storeFromCookies(document.cookie)
  if (named === heard) {
    heard = undefined
  }

  return heard ?? named
}

/** A browser that refuses the storage throws at every touch of it. The site then has the cookie alone. */
function readRecord(): string | null {
  try {
    return localStorage.getItem(RECORD)
  } catch {
    return null
  }
}

function writeRecord(store: StoreFilter | null): void {
  try {
    if (store === null) {
      localStorage.removeItem(RECORD)
    } else {
      localStorage.setItem(RECORD, store)
    }
  } catch {
    // Refused, or full. Nothing depends on it.
  }
}

function writeCookie(store: StoreFilter): void {
  document.cookie = storeCookie(store, { secure: window.location.protocol === 'https:' })
}

/** Holds a store the reader has just chosen. */
export function rememberStore(store: StoreFilter): void {
  hear(undefined)
  writeCookie(store)
  writeRecord(store)
  announce()
}

/**
 * What a visit finds: the `same` store as the last one, one `restored` from the record after its cookie ended, or one
 * that has `changed`, so that every kept page is another store's.
 */
export type SettledStore = 'same' | 'restored' | 'changed'

/** Makes the cookie and the record agree, once for each visit. The cookie leads, because the site has read it. */
export function settleStore(): SettledStore {
  const recorded = storeOf(readRecord())
  const named = storeNamedIn(document.cookie)

  if (named !== undefined) {
    // Again, for its full age.
    writeCookie(named)
    writeRecord(named)
    return named === recorded ? 'same' : 'changed'
  }
  if (recorded === STORE_FILTERS[0]) {
    return 'same'
  }

  writeCookie(recorded)
  if (storeNamedIn(document.cookie) !== recorded) {
    // Cookies are refused, so the site can only answer for every store. Without the record the next visit asks nothing.
    writeRecord(null)
    return 'changed'
  }
  announce()
  return 'restored'
}

/** Calls back when another tab chooses a store, once all that shows it here is told. Returns what stops it. */
export function onStoreChosenElsewhere(listener: () => void): () => void {
  function onStorage(event: StorageEvent): void {
    if (event.key === RECORD) {
      // The record as it is now. The event can be late, and tell of a store that was chosen before this tab's own.
      const record = readRecord()
      hear(record === null ? undefined : storeOf(record))
      announce()
      listener()
    }
  }

  window.addEventListener('storage', onStorage)
  return () => window.removeEventListener('storage', onStorage)
}
