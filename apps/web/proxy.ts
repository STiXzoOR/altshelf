import { NextRequest, NextResponse } from 'next/server'
import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing.ts'
import { offlinePathFor } from './lib/offline-paths.ts'

const negotiate = createMiddleware(routing)

/**
 * The request without a `*` among its languages: next-intl fails at one, and the reader would have the default language
 * after all the others they named.
 */
function withoutAnyLanguage(request: NextRequest): NextRequest {
  const languages = request.headers.get('accept-language')
  if (languages === null || !languages.includes('*')) {
    return request
  }
  const headers = new Headers(request.headers)
  headers.set(
    'accept-language',
    languages
      .split(',')
      .filter((language) => !language.trim().startsWith('*'))
      .join(',')
  )

  return new NextRequest(request.url, { headers })
}

/**
 * The reader's language, when it changes the address, and nothing else.
 *
 * It reads `Accept-Language` and the `NEXT_LOCALE` cookie so that a page never has to (§7.2). The page an address means
 * is `next.config.ts`'s to say, because a rewrite there costs a reader nothing and this costs a tenth of a second on
 * every request it sees, before the edge's cache is asked (ADR 0048). So it runs for a request it is likely to redirect.
 * An answer that is not a redirect is dropped: next-intl's own rewrite does not know the store.
 *
 * Milestone 8 adds the single-source mode decision here (ADR 0038) — a branch above this call, on the same request.
 */
export default function proxy(request: NextRequest): NextResponse {
  // The service worker keeps one of each language, and chooses. This one has to be the default language's.
  if (request.nextUrl.pathname === offlinePathFor('/')) {
    return NextResponse.next()
  }
  const answer = negotiate(withoutAnyLanguage(request))

  return answer.headers.has('location') ? answer : NextResponse.next()
}

export const config = {
  /**
   * The hidden prefix of the default locale, always; and a page without a prefix, for a reader who chose another language
   * or whose browser names one of ours before English. A language is matched at the start of its tag, because `ca-es` is
   * no Spanish. The pattern reads the order of the list and next-intl the weights in it, which a browser writes to say the
   * same. Where they do not, `de;q=0.1,en;q=0.9` runs for nothing, and `en;q=0.8,de;q=0.9` has the page in English. Next reads this without running it, so everything is written out, and `proxy.test.ts` compares it with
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
