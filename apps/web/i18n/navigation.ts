import { createNavigation } from 'next-intl/navigation'
import { routing } from './routing.ts'

/**
 * Locale-aware navigation. Every `href` in the app goes through these, never through `next/link`: with a hidden
 * default prefix a bare `<Link href='/apps'>` is right in `en-GB` and wrong in every other locale, which is the
 * kind of bug that only appears once a translation lands.
 *
 * Named rather than destructured, per `docs/patterns/code-style.md` §5.
 */
const navigation = createNavigation(routing)

export const Link = navigation.Link
export const redirect = navigation.redirect
export const usePathname = navigation.usePathname
export const useRouter = navigation.useRouter
export const getPathname = navigation.getPathname
