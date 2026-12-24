/**
 * What the service worker keeps, as rules about addresses and answers. Nothing here touches a cache.
 */
import { routing } from '../../i18n/routing.ts'

const ASSETS = '/_next/static/'

/** What is never a page: the API, the framework's and the platform's own addresses, and the worker itself. */
const NEVER = ['/api/', '/_next/', '/_vercel/', '/serwist/']

/**
 * The submit flow at its own address, and the page that opens a link shared to the app. That one reads the link once: a
 * kept copy that is renewed would be a second reader, and find none.
 */
const NOT_KEPT = new Set(
  ['/submit', '/share'].flatMap((path) => [path, ...routing.locales.map((locale) => `/${locale}${path}`)])
)

/**
 * Whether an address of ours may be kept as a page. What answers it decides the rest.
 *
 * Not a search: its words are in the address, and what a reader looked for is on their device only where they see it and
 * can clear it.
 */
export function isPage(url: URL): boolean {
  return (
    !NEVER.some((prefix) => url.pathname.startsWith(prefix)) &&
    !NOT_KEPT.has(url.pathname) &&
    !url.searchParams.has('submit') &&
    !url.searchParams.has('q')
  )
}

/**
 * Whether an answer is a page to keep: a document of ours that went well.
 *
 * Not one that was redirected, because a browser refuses it for a navigation. Not a flight answer, which is part of a
 * page and depends on the page it was asked from.
 */
export function mayKeep(response: Response): boolean {
  return (
    response.status === 200 &&
    response.type === 'basic' &&
    !response.redirected &&
    (response.headers.get('content-type') ?? '').startsWith('text/html')
  )
}

/** A script, a style or a font of the build. */
export const isAsset = (url: URL): boolean => url.pathname.startsWith(ASSETS)

/**
 * The key an asset is kept under: its address without the deployment's name, which Next adds to every one. The name of
 * the file comes from its content, so two deployments that name the same file mean the same file.
 */
export function assetKey(address: string): string {
  const url = new URL(address)
  url.search = ''

  return url.href
}

/**
 * The scripts and styles a document names, which it cannot be shown without.
 *
 * As it names them, with the deployment. The browser has just loaded them under that address, so keeping them costs no
 * download, and while two deployments are live the one that has the file is the one that is asked.
 */
export function assetsOf(html: string): string[] {
  const named = html.matchAll(/<(?:script|link)\b[^>]*?\s(?:src|href)="(\/_next\/static\/[^"]+)/g)

  return [...new Set([...named].map((match) => match[1] ?? ''))]
}

/** The page a request is about: its address without the mark the router adds, and without a place on the page. */
export function addressOf(request: string): string {
  const url = new URL(request)
  url.searchParams.delete('_rsc')
  url.hash = ''

  return url.href
}

/**
 * The deployment a document came from, which Next writes on its first element. A page changes with a deployment and at no
 * other time (ADR 0044), so two copies that name the same one are the same page. A build without a name has none to say.
 */
export const deploymentOf = (html: string): string => /<html\b[^>]*\sdata-dpl-id="([^"]*)"/.exec(html)?.[1] ?? ''
