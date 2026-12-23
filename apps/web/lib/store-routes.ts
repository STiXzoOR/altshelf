/**
 * Which page an address means, under the reader's store (ADR 0048).
 *
 * A page lives at `/<locale>/<store>/…`, and nobody sees that. The rewrites here read the store's cookie at the edge, before
 * its cache is asked, so each store's page is an entry of its own and no page has to read a cookie.
 */
import type { NextConfig } from 'next'
import { STORE_IDS } from '@altshelf/constants/stores'
import { routing } from '../i18n/routing.ts'
import { STORE_COOKIE } from '../modules/shell/store-cookie.ts'

type Header = Awaited<ReturnType<NonNullable<NextConfig['headers']>>>[number]
type Rewrite = Extract<Awaited<ReturnType<NonNullable<NextConfig['rewrites']>>>, unknown[]>[number]

const PREFIXES = routing.locales.toReversed().map((locale) => `${locale}(?:/|$)`)

/**
 * A page without a locale in front: everything except the other prefixes, the API, the published feeds, the two design
 * files, Next's own assets and a real file.
 *
 * "A real file" is a path *ending* in an asset extension, not any path with a dot in it. A bundle id is reverse-DNS, so
 * `/sources/stix/apps/com.rileytestut.Delta` is full of dots, and leaving it out makes every app page a 404.
 */
export const UNPREFIXED = `(?!${PREFIXES.join('|')}|api|feeds|design\\.md|brand\\.css|_next|_vercel|.*\\.(?:ico|png|jpe?g|gif|svg|webp|avif|css|js|mjs|map|json|txt|xml|webmanifest|woff2?|ttf)$).*`

/** Next writes a share image's address from the page's own path, so it arrives with the locale and the store in it. */
const UNDER_A_LOCALE = '(?!.*opengraph-image-).+'

/**
 * The rewrites of one address: one per store the cookie can name, and every store for any other value or none. Each names
 * its store itself, so nothing a cookie says is ever written into a path.
 */
function byStore(source: string, locale: string, rest: string): Rewrite[] {
  return [
    ...STORE_IDS.map((store) => ({
      source,
      has: [{ type: 'cookie' as const, key: STORE_COOKIE, value: store }],
      destination: `/${locale}/${store}${rest}`
    })),
    { source, destination: `/${locale}/all${rest}` }
  ]
}

export const STORE_REWRITES: readonly Rewrite[] = routing.locales.flatMap((locale) =>
  locale === routing.defaultLocale
    ? [...byStore('/', locale, ''), ...byStore(`/:path(${UNPREFIXED})`, locale, '/:path')]
    : [...byStore(`/${locale}`, locale, ''), ...byStore(`/${locale}/:path(${UNDER_A_LOCALE})`, locale, '/:path')]
)

/**
 * The pages whose state is their query, which a path cannot describe.
 *
 * Next renders them for every request and says `no-store`. Vercel's own header overrules that at the edge, where the full
 * address is the key, so `?q=delta` is rendered once. In front of the rewrites, because a header is matched against the
 * address the reader sent.
 */
const QUERY_PAGES = ['/apps', '/sources', '/sources/:slug/apps']

export const EDGE_HEADERS: readonly Header[] = routing.locales
  .map((locale) => (locale === routing.defaultLocale ? '' : `/${locale}`))
  .flatMap((prefix) =>
    QUERY_PAGES.map((page) => ({
      source: `${prefix}${page}`,
      headers: [
        // A year, which is Vercel's longest. A deployment has a cache of its own, so the next one starts empty.
        { key: 'Vercel-CDN-Cache-Control', value: 'max-age=31536000' },
        { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }
      ]
    }))
  )
