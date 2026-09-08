/**
 * The request's cookies, for a page rendered outside a request.
 *
 * `cookies()` from `next/headers` needs a request scope, and a page test renders the page directly. The store is
 * the one cookie a page reads (ADR 0043), so this is a jar a test can put a store in and a stand-in for the module
 * that reads it. `__tests__/setup.ts` installs it for every test; a file that needs `headers()` as well mocks the
 * module itself.
 */
import type { StoreFilter } from '@/modules/shell/preferences'
import { STORE_COOKIE } from '@/modules/shell/store-cookie'

const jar = new Map<string, string>()

/** Puts the reader's store in the jar, as the browser's cookie would. */
export function givenStore(store: StoreFilter): void {
  jar.set(STORE_COOKIE, store)
}

export function clearCookies(): void {
  jar.clear()
}

/** What `vi.mock('next/headers')` hands back. */
export function nextHeaders() {
  return {
    cookies: async () => ({
      get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) as string } : undefined),
      has: (name: string) => jar.has(name),
      getAll: () => [...jar].map(([name, value]) => ({ name, value }))
    }),
    headers: async () => new Headers()
  }
}
