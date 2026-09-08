import { createNavigation } from 'next-intl/navigation'
import { routing } from './routing.ts'

/**
 * Locale-aware navigation. Every `href` in the app goes through this, never through `next/link`: with a hidden
 * default prefix a bare `<Link href='/apps'>` is right in `en-GB` and wrong in every other locale, which is the
 * kind of bug that only appears once a translation lands.
 *
 * `createNavigation` also returns `redirect`, `usePathname`, `useRouter` and `getPathname`. They are exported by
 * the task that first reads one — an export nothing imports fails knip, which is the rule that keeps this file
 * honest. Named rather than destructured, per `docs/patterns/code-style.md` §5.
 */
const navigation = createNavigation(routing)

export const Link = navigation.Link
/** The locale-less path of the current page, for a link to the same page in another language. */
export const usePathname = navigation.usePathname
/** The router, for a refresh after a preference the server reads has changed (ADR 0043). */
export const useRouter = navigation.useRouter
/** Sends the reader to a page in their locale. `/submit` (2026-09-07). */
export const redirect = navigation.redirect
