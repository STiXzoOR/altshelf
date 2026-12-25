import { createNavigation } from 'next-intl/navigation'
import { AskingLink, useAskingRouter } from './asking.tsx'
import { readerPath } from './paths.ts'
import { routing } from './routing.ts'

/**
 * Locale-aware navigation. Every `href` in the app goes through this, never through `next/link`: with a hidden
 * default prefix a bare `<Link href='/apps'>` is right in `en-GB` and wrong in every other locale, which is the
 * kind of bug that only appears once a translation lands.
 *
 * What `createNavigation` returns is exported by the task that first reads it — an export nothing imports fails knip,
 * which is the rule that keeps this file honest. Named rather than destructured, per `docs/patterns/code-style.md` §5.
 */
const navigation = createNavigation(routing)

/** Says which page it asks for, as every way to one does (`asking.tsx`). */
export const Link = AskingLink
/** The current page's path without its locale or its store, for a link to the same page in another language. */
export function usePathname(): string {
  return readerPath(navigation.usePathname())
}
/** The router, for a refresh after the store has changed (ADR 0048). */
export const useRouter = useAskingRouter
/** A page's path in a locale, for an address that leaves the site: a code to scan, a link to copy. */
export const getPathname = navigation.getPathname
/** Sends the reader to a page in their locale. `/submit` (2026-09-07). */
export const redirect = navigation.redirect
/** The same, for an address that has moved for good. `/categories/games` (2026-12-24). */
export const permanentRedirect = navigation.permanentRedirect
