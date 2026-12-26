/**
 * Which page an address means, under the reader's store (ADR 0048).
 *
 * A page lives at `/<locale>/<store>/…`, and nobody sees that. The rewrites here read the store's cookie at the edge, before
 * its cache is asked, so each store's page is an entry of its own and no page has to read a cookie.
 */
import type { NextConfig } from 'next'
import { STORE_IDS } from '@altshelf/constants/stores'
import { CRAWLED } from '../i18n/paths.ts'
import { routing } from '../i18n/routing.ts'
import { STORE_COOKIE } from '../modules/shell/store-cookie.ts'

type Header = Awaited<ReturnType<NonNullable<NextConfig['headers']>>>[number]
type Rewrite = Extract<Awaited<ReturnType<NonNullable<NextConfig['rewrites']>>>, unknown[]>[number]

const PREFIXES = routing.locales.toReversed().map((locale) => `${locale}(?:/|$)`)

/** The last word of a share image's address, which is otherwise its page's (`modules/hub/og-address.ts`). */
const SHARE_IMAGE = '(?:.*/)?opengraph-image'

/** Where BotID's questions go, script and all (`botid/next/config`). `proxy.test.ts` holds it to the package. */
const BOT_CHECK = '149e9513-01fa-4fb0-aad4-566afd725d1b'

/**
 * A page without a locale in front: everything except the other prefixes, the API, the published feeds, the two design
 * files, Next's own assets, the bot check, a share image and a real file.
 *
 * "A real file" is a path *ending* in an asset extension, not any path with a dot in it. A bundle id is reverse-DNS, so
 * `/sources/stix/apps/com.rileytestut.Delta` is full of dots, and leaving it out makes every app page a 404.
 * One id does end like a file, `in.umango.xml`, so nothing under an app list is ever read as one.
 */
export const UNPREFIXED = `(?!${PREFIXES.join('|')}|api|feeds|design\\.md|brand\\.css|_next|_vercel|${BOT_CHECK}|${SHARE_IMAGE}$|(?!(?:sources/[^/]+/)?apps/).*\\.(?:ico|png|jpe?g|gif|svg|webp|avif|css|js|mjs|map|json|txt|xml|webmanifest|woff2?|ttf)$).*`

const UNDER_A_LOCALE = `(?!${SHARE_IMAGE}$).+`

/**
 * A page's share image, which is every store's whatever the cookie says: whoever receives a link has chosen none. The
 * store is no part of its address either, so one with a store typed into it leads to a page that does not exist.
 */
function shareImages(locale: string): Rewrite {
  const isDefault = locale === routing.defaultLocale

  return {
    source: isDefault ? `/:path((?!${PREFIXES.join('|')})${SHARE_IMAGE})` : `/${locale}/:path(${SHARE_IMAGE})`,
    destination: `/${locale}/all/:path`
  }
}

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

/** What a crawler calls itself. A page read by one we do not know is kept like a reader's, and costs what that does. */
const CRAWLER = {
  type: 'header' as const,
  key: 'user-agent',
  value: '.*(?:[Bb]ot|[Cc]rawler|[Ss]pider|external(?:agent|hit)).*'
}

/** An app, its versions, a source, its news and a story: every page of a publisher's that is kept by its path. */
const PUBLISHERS =
  '(?:sources/[^/]+/)?apps/(?!opengraph-image$)[^/]+(?:/versions)?|sources/(?!opengraph-image$)[^/]+(?:/news)?|news/[^/]+/(?!opengraph-image$)[^/]+'

/**
 * A publisher's page for a crawler, which is rendered for it and never kept in the store we pay to write to (ADR 0052).
 * It has no cookie to go by, so it is every store's.
 */
function crawled(locale: string): Rewrite {
  const prefix = locale === routing.defaultLocale ? '' : `/${locale}`

  return {
    source: `${prefix}/:path(${PUBLISHERS})`,
    has: [CRAWLER],
    destination: `/${locale}/all/${CRAWLED}/:path`
  }
}

/**
 * The start page, which goes before the files and every other page after them.
 *
 * The router asks for a page's update with a header, and Vercel makes that the end of the path, `/apps.rsc`, between the
 * two. At `/` there is nothing to put an end on, so Vercel takes it off again, and a rewrite after the files was answered
 * with a whole document: every tap on Today loaded the site anew (2026-12-25). `next start` does none of this.
 */
export const HOME_REWRITES: readonly Rewrite[] = byStore('/', routing.defaultLocale, '')

/**
 * Every other page. The languages with a prefix come first: to the pattern without one, `/de.rsc` is a page like any
 * other, and it would be looked for in English.
 */
export const STORE_REWRITES: readonly Rewrite[] = [
  ...routing.locales.map((locale) => crawled(locale)),
  ...routing.locales.flatMap((locale) =>
    locale === routing.defaultLocale
      ? []
      : [
          shareImages(locale),
          ...byStore(`/${locale}`, locale, ''),
          ...byStore(`/${locale}/:path(${UNDER_A_LOCALE})`, locale, '/:path')
        ]
  ),
  shareImages(routing.defaultLocale),
  ...byStore(`/:path(${UNPREFIXED})`, routing.defaultLocale, '/:path')
]

/**
 * A file of the sitemap, at the root. One in a folder speaks only for the addresses under that folder, until somebody
 * hands it in by hand (Google's "Build and submit a sitemap").
 */
export const SITEMAP_REWRITE: Rewrite = {
  source: '/sitemap-:id([a-z0-9-]+).xml',
  destination: '/sitemaps/sitemap/:id.xml'
}

/** The pages whose state is their query, which a path cannot describe. Next renders them for every request. */
const QUERY_PAGES = ['/apps', '/sources', '/sources/:slug/apps']

/** A year, which is Vercel's longest. A deployment has a cache of its own, so the next one starts empty. */
const UNTIL_DEPLOY = 'max-age=31536000'

/**
 * For an answer that can be a 200 with an error inside it, which the edge cannot tell from a good one.
 *
 * A minute, with no `stale-while-revalidate`, because that would hand the error to one more reader. Trying again works
 * within the minute, and readers who arrive together still share one render.
 */
const BRIEFLY = 'max-age=60'

/** The two headers of a page that is rendered per request, for whoever `has` describes, or for everybody. */
const keptByTheEdge = (source: string, has: NonNullable<Header['has']> = []): Header[] => [
  {
    source,
    ...(has.length === 0 ? {} : { has }),
    headers: [
      { key: 'Vercel-CDN-Cache-Control', value: BRIEFLY },
      { key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }
    ]
  },
  {
    source,
    has: [...has, { type: 'header', key: 'user-agent', value: '.{1,1000}' }],
    missing: [{ type: 'header', key: 'rsc' }],
    headers: [{ key: 'Vercel-CDN-Cache-Control', value: UNTIL_DEPLOY }]
  }
]

/**
 * How long the edge keeps a page that is rendered per request, by its full address, so `?q=delta` is rendered once.
 *
 * Next says `no-store`, and Vercel's own header overrules it at the edge. The edge stores a 200 and never a 500, and
 * Next answers a failed render with a 500 only for a document whose metadata it waited for. The router's request (`rsc`)
 * is a 200 whatever happens. So a brief life is the rule, and a document earns the year: `htmlLimitedBots` in
 * `next.config.ts` makes Next wait for the metadata, except for a user agent that is missing or over 1024 characters.
 *
 * The last header that matches wins. They are matched against the address the reader sent, before the rewrites.
 */
export const EDGE_HEADERS: readonly Header[] = routing.locales
  .map((locale) => (locale === routing.defaultLocale ? '' : `/${locale}`))
  .flatMap((prefix) => [
    ...QUERY_PAGES.flatMap((page) => keptByTheEdge(`${prefix}${page}`)),
    ...keptByTheEdge(`${prefix}/:path(${PUBLISHERS})`, [CRAWLER])
  ])

/**
 * The stores' own icons, which a browser keeps for a year: a new picture takes a new name (`store-icon.tsx`). Vercel would
 * have it ask again for each of them on every page.
 */
export const STORE_ICON_HEADERS: Header = {
  source: '/icons/stores/:file',
  headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]
}
