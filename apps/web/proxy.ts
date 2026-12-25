import { type NextRequest, NextResponse } from 'next/server'
import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing.ts'
import { offlinePathFor } from './lib/offline-paths.ts'

const negotiate = createMiddleware(routing)

/**
 * The reader's language, when it changes the address, and nothing else.
 *
 * It reads `Accept-Language` and the `NEXT_LOCALE` cookie so that a page never has to (§7.2). The page an address means
 * is `next.config.ts`'s to say, because a rewrite there costs a reader nothing and this costs a tenth of a second on
 * every request it sees, before the edge's cache is asked (ADR 0048). So it runs only for a request it is going to
 * redirect, and an answer that is not a redirect is dropped: next-intl's own rewrite does not know the store.
 *
 * Milestone 8 adds the single-source mode decision here (ADR 0038) — a branch above this call, on the same request.
 */
export default function proxy(request: NextRequest): NextResponse {
  // The service worker keeps one of each language, and chooses. This one has to be the default language's.
  if (request.nextUrl.pathname === offlinePathFor('/')) {
    return NextResponse.next()
  }
  const answer = negotiate(request)

  return answer.headers.has('location') ? answer : NextResponse.next()
}

export const config = {
  /**
   * The hidden prefix of the default locale, always; and a page without a prefix, for a reader who chose another language
   * or whose browser names one of ours before English. A language is matched at the start of its tag, because `ca-es` is
   * no Spanish. Next reads this without running it, so everything is written out, and `proxy.test.ts` compares it with
   * the list in `i18n/routing.ts`.
   *
   * The pattern of the pages is `UNPREFIXED` in `lib/store-routes.ts`, which says what it leaves out and why.
   */
  matcher: [
    '/en-GB',
    '/en-GB/(.*)',
    {
      source:
        '/((?!pt-BR(?:/|$)|fr(?:/|$)|es(?:/|$)|el(?:/|$)|de(?:/|$)|en-GB(?:/|$)|api|feeds|design\\.md|brand\\.css|_next|_vercel|149e9513-01fa-4fb0-aad4-566afd725d1b|(?:.*/)?opengraph-image$|(?!(?:sources/[^/]+/)?apps/).*\\.(?:ico|png|jpe?g|gif|svg|webp|avif|css|js|mjs|map|json|txt|xml|webmanifest|woff2?|ttf)$).*)',
      has: [{ type: 'cookie', key: 'NEXT_LOCALE', value: '(?:de|el|es|fr|pt-BR)' }]
    },
    {
      source:
        '/((?!pt-BR(?:/|$)|fr(?:/|$)|es(?:/|$)|el(?:/|$)|de(?:/|$)|en-GB(?:/|$)|api|feeds|design\\.md|brand\\.css|_next|_vercel|149e9513-01fa-4fb0-aad4-566afd725d1b|(?:.*/)?opengraph-image$|(?!(?:sources/[^/]+/)?apps/).*\\.(?:ico|png|jpe?g|gif|svg|webp|avif|css|js|mjs|map|json|txt|xml|webmanifest|woff2?|ttf)$).*)',
      has: [
        {
          type: 'header',
          key: 'accept-language',
          value: '(?:(?!\\s*en\\b)[^,]*,)*\\s*(?:de|el|es|fr|pt)\\b.*'
        }
      ],
      missing: [{ type: 'cookie', key: 'NEXT_LOCALE' }]
    }
  ]
}
