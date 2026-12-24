/// <reference lib="webworker" />
/**
 * The service worker: what a reader has seen is there without a network (redesign spec §7.4).
 *
 * | Cache      | Holds                                 | Strategy                                   | Bound               |
 * | ---------- | ------------------------------------- | ------------------------------------------ | ------------------- |
 * | precache   | the offline page, in every language   | with the worker's installation             | one version         |
 * | `pages`    | documents, all of the reader's store  | network first, a kept one after 3 seconds  | 40, 30 days         |
 * | `assets`   | scripts, styles and fonts, by name    | cache first: a name is its content        | 200, 30 days unused |
 * | `artwork`  | what `/_next/image` answers           | the kept one, and asks for the next time  | 150, 30 days unused |
 *
 * A link shared to the installed app is posted to `/share`, and never gets there: the worker keeps it in `shared` until
 * the page has read it.
 *
 * Everything else goes to the network as if there were no worker: a search, the API, the submit flow, everything that is not a
 * GET, and every other origin. Serwist's own list of caches keeps some of each, so it is not used.
 *
 * The router's own requests are never kept. Each depends on the page it was asked from, and one can be a 200 with an
 * error in it (ADR 0048). Without an answer the router asks for the document instead, and that is what is kept.
 *
 * It reads no cookie and no storage, and sends nothing anywhere. The names of the caches carry no version, because every
 * version keeps the same things in them and a page is shown only when it is whole (`lib/worker/kept-pages.ts`).
 */
import {
  CacheFirst,
  ExpirationPlugin,
  NetworkFirst,
  NetworkOnly,
  type PrecacheEntry,
  type RouteHandlerCallback,
  type RouteMatchCallback,
  Serwist,
  type SerwistGlobalConfig,
  type SerwistPlugin,
  StaleWhileRevalidate
} from 'serwist'
import { OFFLINE_PATHS, offlinePathFor } from '../lib/offline-paths.ts'
import { ASSETS_CACHE, KeptPages, PAGES_CACHE } from '../lib/worker/kept-pages.ts'
import { isAnsweredLate } from '../lib/worker/patience.ts'
import { addressOf, assetKey, isAsset, isPage } from '../lib/worker/rules.ts'
import { keepShared } from '../lib/worker/share.ts'

declare global {
  interface WorkerGlobalScope extends SerwistGlobalConfig {
    __SW_MANIFEST: (PrecacheEntry | string)[] | undefined
  }
}

declare const self: ServiceWorkerGlobalScope

const MONTH = 60 * 60 * 24 * 30

/** The edge answers in under half a second, and the first reader of a page after a deployment waits about one. */
const PATIENCE_SECONDS = 3

/** Never an error, and never an answer the worker cannot see into. */
const onlyGood: SerwistPlugin = {
  cacheWillUpdate: async (param) => (param.response.status === 200 ? param.response : null)
}

const assets = new CacheFirst({
  cacheName: ASSETS_CACHE,
  matchOptions: { ignoreVary: true },
  plugins: [
    { cacheKeyWillBeUsed: async (param) => assetKey(param.request.url) },
    onlyGood,
    new ExpirationPlugin({ maxEntries: 200, maxAgeSeconds: MONTH, maxAgeFrom: 'last-used' })
  ]
})

const keptPages = new KeptPages({
  keepAsset: async (url, event) => {
    // Both: the answer, and the moment it is in the cache.
    await Promise.all(assets.handleAll({ request: new Request(url), event }))
  }
})

const pages = new NetworkFirst({
  cacheName: PAGES_CACHE,
  networkTimeoutSeconds: PATIENCE_SECONDS,
  // Documents only, so nothing they vary by can tell two of them apart.
  matchOptions: { ignoreVary: true },
  plugins: [keptPages, new ExpirationPlugin({ maxEntries: 40, maxAgeSeconds: MONTH })]
})

const artwork = new StaleWhileRevalidate({
  cacheName: 'artwork',
  plugins: [
    onlyGood,
    // The first to go when the device runs out of room.
    new ExpirationPlugin({ maxEntries: 150, maxAgeSeconds: MONTH, maxAgeFrom: 'last-used', purgeOnQuotaError: true })
  ]
})

const network = new NetworkOnly()

/** A navigation inside the site. A prefetch is left alone: nobody is waiting for it. */
const isFlight: RouteMatchCallback = (options) =>
  options.sameOrigin &&
  options.request.headers.get('rsc') === '1' &&
  !options.request.headers.has('next-router-prefetch') &&
  !options.request.headers.has('next-router-segment-prefetch')

/**
 * The network's answer, unless it is late and the page is kept: the request then fails, and the router opens the
 * document. A page that is not kept is worth any wait.
 */
const flight: RouteHandlerCallback = async (options) => {
  const answer = network.handle(options)
  const isLate = await isAnsweredLate(answer, {
    milliseconds: PATIENCE_SECONDS * 1000,
    isKept: () => keptPages.has(addressOf(options.request.url))
  })
  if (isLate) {
    answer.catch(() => {})
    return Response.error()
  }

  return answer
}

/** A document the browser opens, or one a page asks to have kept (`modules/shell/kept-pages.tsx`). */
const isKeptPage: RouteMatchCallback = (options) =>
  options.sameOrigin &&
  isPage(options.url) &&
  (options.request.destination === 'document' || options.event.type === 'message')

const serwist = new Serwist({
  precacheEntries: self.__SW_MANIFEST ?? [],
  // The offline page has to be whole, too.
  precacheOptions: { cleanupOutdatedCaches: true, plugins: [{ cacheDidUpdate: keptPages.cacheDidUpdate }] },
  // Task 58b makes this `false`: Serwist then waits for the page to say `SKIP_WAITING`.
  skipWaiting: true,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      method: 'POST',
      matcher: (options) => options.sameOrigin && options.url.pathname === '/share',
      handler: (options) => keepShared(options.request)
    },
    { matcher: isFlight, handler: flight },
    { matcher: isKeptPage, handler: pages },
    // A document that is not kept still has the offline page to stand in for it.
    { matcher: (options) => options.sameOrigin && options.request.destination === 'document', handler: network },
    { matcher: (options) => options.sameOrigin && isAsset(options.url), handler: assets },
    { matcher: (options) => options.sameOrigin && options.url.pathname === '/_next/image', handler: artwork }
  ],
  fallbacks: {
    entries: OFFLINE_PATHS.map((url) => ({
      url,
      matcher: (param) =>
        param.request.destination === 'document' && offlinePathFor(new URL(param.request.url).pathname) === url
    }))
  }
})

serwist.addEventListeners()

self.addEventListener('message', (event) => {
  if (event.data?.type === 'FORGET_PAGES') {
    event.waitUntil(keptPages.forget(event.data.page))
  }
})
