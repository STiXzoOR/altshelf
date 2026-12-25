import { unstable_doesMiddlewareMatch } from 'next/experimental/testing/server'
import { NextRequest } from 'next/server'
import { withBotId } from 'botid/next/config'
import { describe, expect, it } from 'vitest'
import { routing } from '../i18n/routing.ts'
import { UNPREFIXED } from '../lib/store-routes.ts'
import proxy, { config } from '../proxy.ts'

/**
 * The proxy chooses a language, and runs only when that ends in a redirect (ADR 0048).
 *
 * It runs before the edge's cache is asked, so a page it runs on costs a tenth of a second or more even when the edge
 * holds it. Everything else about an address is a rewrite in `next.config.ts`.
 */
const GERMAN = { 'accept-language': 'de-DE,de;q=0.9,en;q=0.8' }

/** Browsers that ask for a language of ours before English, and the one it is. */
const ASKING = [
  ['de-DE,de;q=0.9,en;q=0.8', 'de'],
  ['de-AT,en-GB;q=0.9,en;q=0.8', 'de'],
  ['el-GR,el;q=0.9,en-US;q=0.8,en;q=0.7', 'el'],
  ['el', 'el'],
  ['es-ES,es;q=0.9,en;q=0.8', 'es'],
  ['es-419,es;q=0.9,en;q=0.8', 'es'],
  ['es-419,en-GB;q=0.9', 'es'],
  ['es-MX, en-US;q=0.5', 'es'],
  ['fr-FR,fr;q=0.9,en-GB;q=0.8,en;q=0.7', 'fr'],
  ['fr-CA,en-CA;q=0.9,en;q=0.8', 'fr'],
  ['pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7', 'pt-BR'],
  ['pt-PT,pt;q=0.9,en;q=0.8', 'pt-BR'],
  ['pt-PT,en-GB;q=0.9', 'pt-BR'],
  // A language we do not have comes first, and one we have before English.
  ['it-IT,it;q=0.9,fr;q=0.8,en;q=0.7', 'fr'],
  ['fr-FR,de;q=0.9,en;q=0.8', 'fr']
] as const

/** Browsers whose reader has English: it comes first of what we have, or nothing we have comes at all. */
const NOT_ASKING = [
  'en-GB,en;q=0.9',
  'en-US,en;q=0.9,es;q=0.8',
  'it-IT,en;q=0.9,fr;q=0.8',
  'it-IT, en;q=0.9, fr;q=0.8',
  'ja,zh-CN;q=0.9',
  // Languages of Spain, France and Belgium, whose regions look like our languages.
  'ca-es,en;q=0.9',
  'br-fr,en;q=0.9',
  'nds-de,en;q=0.9'
]

const BRITISH = { 'accept-language': 'en-GB,en;q=0.9,de;q=0.8' }

interface Reader {
  headers?: Record<string, string>
  cookies?: Record<string, string>
}

const runs = (url: string, reader: Reader = {}): boolean => unstable_doesMiddlewareMatch({ config, url, ...reader })

const PAGES = [
  '/',
  '/apps',
  '/sources/stix',
  // A bundle id is reverse-DNS and full of dots, and a matcher that excludes "anything with a dot" — which is the one
  // every next-intl example ships — would skip it.
  '/sources/stix/apps/com.rileytestut.Delta',
  '/sources/stix/apps/com.rileytestut.Delta/versions',
  '/apps/org.dolphin-emu.dolphinios',
  '/apps/in.umango.xml',
  '/sources/stix/apps/in.umango.xml',
  '/offline'
]

describe('the proxy matcher', () => {
  it('means the same pages the rewrites do, though Next needs it written out', () => {
    const sources = config.matcher.flatMap((matcher) => (typeof matcher === 'string' ? [] : [matcher.source]))

    expect(sources).toEqual([`/(${UNPREFIXED})`, `/(${UNPREFIXED})`])
  })

  it('names the languages there are, though Next needs those written out too', () => {
    const others = routing.locales.filter((locale) => locale !== routing.defaultLocale)
    const spoken = others.map((locale) => locale.split('-')[0]).join('|')

    expect(config.matcher.flatMap((matcher) => (typeof matcher === 'string' ? [] : matcher.has))).toEqual([
      { type: 'cookie', key: 'NEXT_LOCALE', value: `(?:${others.join('|')})` },
      { type: 'header', key: 'accept-language', value: `(?:(?!\\s*en\\b)[^,]*,)*\\s*(?:${spoken})\\b.*` }
    ])
  })

  it.each(ASKING)('runs for a browser that asks for "%s"', (languages) => {
    expect(runs('/apps', { headers: { 'accept-language': languages } })).toBe(true)
  })

  it.each(NOT_ASKING)('does not run for one that asks for "%s"', (languages) => {
    expect(runs('/apps', { headers: { 'accept-language': languages } })).toBe(false)
  })

  it.each(routing.locales)('leaves the choice of %s to the cookie, whatever the browser asks for', (locale) => {
    for (const [languages] of ASKING) {
      expect(runs('/apps', { headers: { 'accept-language': languages }, cookies: { NEXT_LOCALE: locale } })).toBe(
        locale !== routing.defaultLocale
      )
    }
  })

  it.each(PAGES)('leaves %s to the edge for a reader of the default language', (page) => {
    expect(runs(page)).toBe(false)
    expect(runs(page, { headers: BRITISH })).toBe(false)
    expect(runs(page, { cookies: { NEXT_LOCALE: 'en-GB' }, headers: GERMAN })).toBe(false)
  })

  it.each(PAGES)('runs on %s for a reader whose browser prefers German, or who chose it', (page) => {
    expect(runs(page, { headers: GERMAN })).toBe(true)
    expect(runs(page, { cookies: { NEXT_LOCALE: 'de' }, headers: BRITISH })).toBe(true)
  })

  it('never runs on a page that already says its language', () => {
    expect(runs('/de', { headers: GERMAN })).toBe(false)
    expect(runs('/de/apps', { cookies: { NEXT_LOCALE: 'de' } })).toBe(false)
    expect(runs('/pt-BR/apps', { headers: GERMAN })).toBe(false)
    expect(runs('/el', { cookies: { NEXT_LOCALE: 'fr' } })).toBe(false)
  })

  it('always runs on the hidden prefix, which it takes away', () => {
    expect(runs('/en-GB')).toBe(true)
    expect(runs('/en-GB/apps/com.rileytestut.Delta')).toBe(true)
    // An image's too, so that the place of its file in the tree, with the store in it, is no address.
    expect(runs('/en-GB/apps/opengraph-image')).toBe(true)
    expect(runs('/en-GB/all/opengraph-image')).toBe(true)
  })

  it.each([
    '/opengraph-image',
    '/apps/com.rileytestut.Delta/opengraph-image',
    '/de/apps/com.rileytestut.Delta/opengraph-image'
  ])('leaves the share image at %s alone, so a page and its picture are in one language', (address) => {
    expect(runs(address)).toBe(false)
    expect(runs(address, { headers: GERMAN })).toBe(false)
    expect(runs(address, { cookies: { NEXT_LOCALE: 'de' } })).toBe(false)
  })

  it.each([
    '/api/v1/search',
    '/feeds/stix/source.json',
    '/design.md',
    '/brand.css',
    '/favicon.ico',
    '/opengraph-image.png',
    '/_next/static/chunk.js',
    // The service worker. A redirect would be an error to a browser that asks for it.
    '/serwist/sw.js'
  ])('never runs on %s', (pathname) => {
    // Feeds and the public API are data (§18.1). A feed that changed shape by locale would be a different feed.
    expect(runs(pathname, { headers: GERMAN })).toBe(false)
  })
})

describe('the bot check’s own addresses', () => {
  it('are never redirected: a question sent to another address is one nobody answers', async () => {
    // Read from the package, so that a version with other addresses fails here and not on a German reader's submission.
    const rewrites = await withBotId({}).rewrites?.()
    const sources = (Array.isArray(rewrites) ? rewrites : []).map((rewrite) => rewrite.source)

    expect(sources.length).toBeGreaterThan(1)
    for (const source of sources) {
      const address = source.replace(':path*', 'some/question')
      expect(runs(address, { headers: GERMAN }), address).toBe(false)
      expect(runs(address, { cookies: { NEXT_LOCALE: 'de' } }), address).toBe(false)
    }
  })
})

describe('the proxy', () => {
  const visit = (path: string, headers: Record<string, string>) =>
    proxy(new NextRequest(`https://altshelf.app${path}`, { headers }))

  it('sends a German reader to the German page', () => {
    expect(visit('/apps', GERMAN).headers.get('location')).toBe('https://altshelf.app/de/apps')
  })

  it.each(ASKING)('sends a browser that asks for "%s" to %s, with its query', (languages, locale) => {
    expect(visit('/sources?trust=official', { 'accept-language': languages }).headers.get('location')).toBe(
      `https://altshelf.app/${locale}/sources?trust=official`
    )
  })

  it('sends a reader to the language they chose, though their browser asks for another', () => {
    const answer = visit('/apps', { ...GERMAN, cookie: 'NEXT_LOCALE=el' })

    expect(answer.headers.get('location')).toBe('https://altshelf.app/el/apps')
  })

  it('takes the hidden prefix away, and remembers the language that was asked for', () => {
    const answer = visit('/en-GB/apps', GERMAN)

    expect(answer.headers.get('location')).toBe('https://altshelf.app/apps')
    expect(answer.cookies.get('NEXT_LOCALE')).toMatchObject({ value: 'en-GB', maxAge: 31_536_000 })
  })

  it('names no page of its own when there is nothing to redirect, because the rewrites know the store', () => {
    const answer = visit('/apps', { 'accept-language': 'de;q=0.1,en;q=0.9' })

    expect(answer.headers.get('location')).toBeNull()
    expect(answer.headers.get('x-middleware-rewrite')).toBeNull()
    expect(answer.headers.get('x-middleware-next')).toBe('1')
  })
})

describe('the languages the proxy announces', () => {
  it('are none: the sitemap names the ones that are whole, and a header would name them all', () => {
    for (const address of ['/en-GB/apps', '/apps']) {
      const answer = proxy(new NextRequest(`https://altshelf.app${address}`, { headers: GERMAN }))

      expect(answer.headers.get('link'), address).toBeNull()
    }
  })
})

it('leaves the offline page in the language of its address: the worker keeps one of each, and chooses', () => {
  const ask = (path: string) => proxy(new NextRequest(`https://altshelf.app${path}`, { headers: GERMAN }))

  expect(ask('/offline').headers.has('location')).toBe(false)
  expect(ask('/apps').headers.get('location')).toBe('https://altshelf.app/de/apps')
})

it.each([
  ['fr-CH, fr;q=0.9, en;q=0.8, de;q=0.7, *;q=0.5', '/fr/apps'],
  ['de,*;q=0.5', '/de/apps'],
  ['*;q=0.1, el', '/el/apps']
])('leads a reader whose browser takes any language after its own to their own: %s', (languages, address) => {
  const answer = proxy(new NextRequest('https://altshelf.app/apps', { headers: { 'accept-language': languages } }))

  expect(answer.headers.get('location')).toBe(`https://altshelf.app${address}`)
})
