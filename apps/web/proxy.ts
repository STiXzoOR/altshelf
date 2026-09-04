import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing.ts'

/**
 * Locale negotiation, and nothing else.
 *
 * It reads `Accept-Language` and the `NEXT_LOCALE` cookie so that a page never has to (§7.2): a page that read
 * either would be dynamic, and the static shell is what makes tens of thousands of catalogue pages affordable.
 *
 * Milestone 8 adds the single-source mode decision here (ADR 0038) — a branch above this call, on the same request.
 */
export default createMiddleware(routing)

export const config = {
  // Everything except the API, the published feeds, the two design files, Next's own assets and anything with a
  // file extension.
  matcher: ['/((?!api|feeds|design\\.md|brand\\.css|_next|_vercel|.*\\..*).*)']
}
