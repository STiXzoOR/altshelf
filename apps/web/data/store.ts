/**
 * The store a page reads the catalogue for (ADR 0043).
 *
 * Read from the request's cookie, inside a page's boundary and nowhere above it: `cookies()` makes the component that
 * calls it dynamic, and the boundary is where every catalogue read already is, so the static shell around it stays
 * static. An absent or unreadable cookie is every store, because a reader who has chosen nothing must see everything.
 */
import { cookies } from 'next/headers'
import type { StoreFilter } from '@/modules/shell/preferences'
import { STORE_COOKIE, storeOf } from '@/modules/shell/store-cookie'

export async function currentStore(): Promise<StoreFilter> {
  const jar = await cookies()
  return storeOf(jar.get(STORE_COOKIE)?.value)
}
