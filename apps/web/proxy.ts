import { type NextRequest, NextResponse } from 'next/server'
import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing.ts'
import { STORE_COOKIE, storeOf } from './modules/shell/store-cookie.ts'

/**
 * Locale negotiation, and nothing else.
 *
 * It reads `Accept-Language` and the `NEXT_LOCALE` cookie so that a page never has to (§7.2): a page that read
 * either would be dynamic, and the static shell is what makes tens of thousands of catalogue pages affordable.
 *
 * Milestone 8 adds the single-source mode decision here (ADR 0038) — a branch above this call, on the same request.
 */
const intl = createMiddleware(routing)

export default function proxy(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith('/spike-')) {
    return intl(request)
  }
  const url = request.nextUrl.clone()
  url.pathname = `/en-GB/${storeOf(request.cookies.get(STORE_COOKIE)?.value)}${url.pathname}`
  return NextResponse.rewrite(url)
}

export const config = {
  /**
   * Everything except the API, the published feeds, the two design files, Next's own assets and a real file.
   *
   * "A real file" is a path *ending* in an asset extension, not — as every next-intl example writes it — any path
   * with a dot in it. A bundle id is reverse-DNS, so `/sources/stix/apps/com.rileytestut.Delta` is full of dots;
   * excluding it skips the locale rewrite, the path then matches no route under `[locale]`, and every app page in
   * the catalogue is a 404.
   */
  matcher: [
    '/((?!api|cfg-|feeds|design\\.md|brand\\.css|_next|_vercel|.*\\.(?:ico|png|jpe?g|gif|svg|webp|avif|css|js|mjs|map|json|txt|xml|webmanifest|woff2?|ttf)$).*)'
  ]
}
