/**
 * The reader's store as a cookie (ADR 0043).
 *
 * Free of `'use client'` on purpose: the browser writes the cookie from the sidebar's menu, the rewrites in
 * `lib/store-routes.ts` turn it into a segment of the path, and a page reads that segment (ADR 0048). All three have to
 * agree on its name, its values and its shape. Everything here is a pure function of strings, so any side can call it.
 */
import { STORE_FILTERS, type StoreFilter } from './preferences.ts'

export const STORE_COOKIE = 'altshelf-store'

/** A year: a preference, not a session. */
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365

const DEFAULT: StoreFilter = STORE_FILTERS[0] ?? 'all'

/** The store a stored value names, or every store for a value nobody wrote. */
export function storeOf(value: string | null | undefined): StoreFilter {
  return STORE_FILTERS.find((store) => store === value) ?? DEFAULT
}

/** The store a `Cookie` header or `document.cookie` names, if it names one. */
export function storeNamedIn(header: string): StoreFilter | undefined {
  const prefix = `${STORE_COOKIE}=`
  const pair = header
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix))

  return STORE_FILTERS.find((store) => store === pair?.slice(prefix.length))
}

/** The same, or every store when it names none. */
export function storeFromCookies(header: string): StoreFilter {
  return storeNamedIn(header) ?? DEFAULT
}

interface StoreCookieOptions {
  /** Set from the browser when the page is served over HTTPS; a cookie for `localhost` cannot carry it. */
  secure?: boolean | undefined
}

/** The cookie string that records a store: the whole site, a year, sent on same-site navigations only. */
export function storeCookie(store: StoreFilter, options: StoreCookieOptions = {}): string {
  return `${STORE_COOKIE}=${store}; path=/; max-age=${MAX_AGE_SECONDS}; samesite=lax${options.secure === true ? '; secure' : ''}`
}
