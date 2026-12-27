/// <reference lib="webworker" />
/**
 * The service worker: what a reader has seen is there without a network (redesign spec §7.4).
 *
 * | Cache      | Holds                                 | Strategy                                   | Bound               |
 * | ---------- | ------------------------------------- | ------------------------------------------ | ------------------- |
 * | `offline`  | the offline page, in their language   | with the worker's installation             | one version         |
 * | `pages`    | documents, all of the reader's store  | network first, a kept one after 3 seconds  | 40, 30 days         |
 * | `assets`   | scripts, styles and fonts, by name    | cache first: a name is its content        | 200, 30 days unused |
 * | `artwork`  | what `/_next/image` answers           | the kept one, and asks for the next time  | 150, 30 days unused |
 * | `shell`    | the store apps' icons and our own     | as `artwork`, and from the installation    | the list            |
 *
 * A link shared to the installed app is posted to `/share`, and never gets there: the worker keeps it in `shared` until
 * the page has read it.
 *
 * Everything else goes to the network as if there were no worker: a search, the API, the submit flow, everything that is not a
 * GET, and every other origin. Serwist's own list of caches keeps some of each, so it is not used.
 *
 * The router's own requests are never kept, and pass the worker by. Each depends on the page it was asked from, and one
 * can be a 200 with an error in it (ADR 0048). Without a network the router asks for the document instead, and that is
 * what is kept. A slow answer is waited for: the worker once gave a tap up after three seconds, and the browser then
 * loaded the whole site, on the network that was slow already (`worker-speed.spec.ts`).
 *
 * An address without a language is a redirect for a reader of another than the default one, and a redirect is not kept.
 * The installed app starts at one. Where the page it leads to is kept, the worker gives the redirect itself, in the
 * language a page has told it (`modules/shell/reader-language.tsx`). On a slow network that is the wait for the network
 * twice, once for each address.
 *
 * A kept page can be of an older deployment, and the network can be there after all: it was slow, or it has come back. The
 * page then asks to have itself renewed (`modules/shell/app-update.tsx`), and the copy that comes is shown at once by the
 * reload that follows, without a second wait for the network.
 *
 * A new version of this worker waits until a page says that it may take over: every page open then is of the old one.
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
import { offlinePathFor } from '../lib/offline-paths.ts'
import { KEPT_PICTURES } from '../lib/shell-pictures.ts'
import { joined } from '../lib/worker/joined.ts'
import { ASSETS_CACHE, KeptPages, PAGES_CACHE } from '../lib/worker/kept-pages.ts'
import { addressInTheirLanguage, keepLanguage, languageAt } from '../lib/worker/language.ts'
import { OFFLINE_CACHE, OfflinePages } from '../lib/worker/offline-pages.ts'
import { addressOf, assetKey, deploymentOf, isAsset, isPage, mayKeep } from '../lib/worker/rules.ts'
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

/**
 * Which version of the site this worker belongs to (`lib/revision.ts`). The build writes it here, on the one entry of what
 * would be Serwist's precache.
 */
const revision = (self.__SW_MANIFEST ?? []).map((entry) => (typeof entry === 'string' ? null : entry.revision))[0]

const offline = new CacheFirst({
  cacheName: OFFLINE_CACHE,
  matchOptions: { ignoreVary: true },
  plugins: [
    { cacheKeyWillBeUsed: async (param) => offlinePages.keyOf(param.request.url) },
    onlyGood,
    // It has to be whole, too.
    { cacheDidUpdate: async (param) => await keptPages.keepAssetsOf(param.newResponse, param.event) }
  ]
})

const offlinePages: OfflinePages = new OfflinePages({
  revision: revision ?? '',
  keepPage: async (address, event) => {
    // Both: the answer, and the moment it is in the cache.
    const [answer] = await Promise.all(offline.handleAll({ request: new Request(address, { cache: 'reload' }), event }))
    return answer
  }
})

/**
 * The way to the reader's own page, where the address that was asked for only leads there. Before a page that is kept at
 * that address: it is from before they chose their language.
 */
const leadsToKept: SerwistPlugin = {
  cachedResponseWillBeUsed: async (param) => {
    const page = param.cachedResponse ?? null
    if (param.request.destination !== 'document') {
      return page
    }
    const address = addressOf(param.request.url)
    const theirs = addressInTheirLanguage(address, await languageAt(address))

    return theirs !== undefined && (await keptPages.has(theirs)) ? Response.redirect(theirs) : page
  }
}

/**
 * The offline page, for a document that cannot be had. Serwist's own `fallbacks` choose by the request alone, and an
 * address without a language says nothing of the reader's.
 */
const standsIn: SerwistPlugin = {
  handlerDidError: async (param) => {
    if (param.request.destination !== 'document') {
      return undefined
    }
    const url = param.request.url

    return await offlinePages.find(url, await languageAt(url))
  }
}

const pages = new NetworkFirst({
  cacheName: PAGES_CACHE,
  networkTimeoutSeconds: PATIENCE_SECONDS,
  // Documents only, so nothing they vary by can tell two of them apart.
  matchOptions: { ignoreVary: true },
  plugins: [keptPages, new ExpirationPlugin({ maxEntries: 40, maxAgeSeconds: MONTH }), leadsToKept, standsIn]
})

/** For a page that is on the screen already, which has no use for the copy it has: without the network it fails. */
const renewal = new NetworkFirst({
  cacheName: PAGES_CACHE,
  matchOptions: { ignoreVary: true },
  plugins: [
    keptPages,
    { cachedResponseWillBeUsed: async () => null },
    new ExpirationPlugin({ maxEntries: 40, maxAgeSeconds: MONTH })
  ]
})

/** The pages renewed under a reader, until the reload that shows them. */
const renewed = new Set<string>()

/** Whether there is a newer page, or no word of it: the page then asks again. */
type Renewal = boolean | 'unanswered'

/**
 * Has a page asked for again, and answers whether there is now one of another deployment than the reader's.
 *
 * Only a whole answer says that there is none. A network that broke off, a page whose files did not come and a site that
 * is failing have not said so.
 */
async function renew(address: string, deployment: string, event: ExtendableEvent): Promise<Renewal> {
  const isNewerHere = async () => (await keptPages.newerThan(address, deployment)) !== undefined
  // The answer that was too slow can have come by now.
  if (await isNewerHere()) {
    return true
  }
  const request = new Request(address, { cache: 'no-cache' })
  // Both: the answer, and the moment it is in the cache.
  const [answer, done] = await Promise.allSettled(renewal.handleAll({ request, event }))
  if (await isNewerHere()) {
    return true
  }
  if (answer.status === 'rejected' || done.status === 'rejected' || answer.value.status >= 500) {
    return 'unanswered'
  }
  // It has come, and is not kept: a file of its own is missing.
  const isMissing = mayKeep(answer.value) && deploymentOf(await answer.value.text()) !== deployment

  return isMissing ? 'unanswered' : false
}

/** Longer than a page waits for an answer. A network that stalls has one request of a page at a time, not one a question. */
const renewOnce = joined<Renewal>({ milliseconds: 60 * 1000, late: 'unanswered' })

async function answerRenewal(address: string, deployment: string, event: ExtendableEvent): Promise<Renewal> {
  const answer = await renewOnce(`${deployment} ${address}`, () => renew(address, deployment, event))
  if (answer === true) {
    renewed.add(address)
  }
  return answer
}

/** The reload that shows a renewed page. It has the copy that has just come, and no wait for the network. */
const showRenewed: RouteHandlerCallback = async (options) => {
  const address = addressOf(options.request.url)
  renewed.delete(address)

  return (await keptPages.find(address)) ?? pages.handle(options)
}

const artwork = new StaleWhileRevalidate({
  cacheName: 'artwork',
  plugins: [
    onlyGood,
    // The first to go when the device runs out of room.
    new ExpirationPlugin({ maxEntries: 150, maxAgeSeconds: MONTH, maxAgeFrom: 'last-used', purgeOnQuotaError: true })
  ]
})

/**
 * The pictures the site draws around every page. Not in the precache, where one that cannot be had stops the whole
 * installation: without an icon there is a glyph, and without the worker nothing is there at all.
 */
const shell = new StaleWhileRevalidate({
  cacheName: 'shell',
  matchOptions: { ignoreVary: true },
  // Next writes the deployment's name on a picture's address, and the picture is the same.
  plugins: [{ cacheKeyWillBeUsed: async (param) => assetKey(param.request.url) }, onlyGood]
})

/** The language a reader has told, or on a first visit, where none has been told yet, that of the page they opened. */
async function offlinePathToKeep(): Promise<string> {
  const language = await languageAt(location.origin)
  if (language !== undefined) {
    return offlinePathFor('/', language)
  }
  const opened = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))[0]

  return offlinePathFor(opened === undefined ? '/' : new URL(opened.url).pathname)
}

self.addEventListener('install', (event) => {
  // A worker without it is not installed.
  event.waitUntil(offlinePathToKeep().then((path) => offlinePages.keep(path, event)))
  const kept = KEPT_PICTURES.flatMap((path) =>
    shell.handleAll({ request: new Request(new URL(path, location.origin)), event })
  )
  event.waitUntil(Promise.allSettled(kept))
})

/** Drops the pictures that only an older version of the site drew: a new one has a new name, and nothing else would. */
async function dropOldPictures(): Promise<void> {
  const cache = await caches.open('shell')
  const old = (await cache.keys()).filter((request) => !KEPT_PICTURES.includes(new URL(request.url).pathname))
  await Promise.all(old.map((request) => cache.delete(request, { ignoreVary: true })))
}

self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all([dropOldPictures(), offlinePages.dropOld()]))
})

const network = new NetworkOnly({ plugins: [standsIn] })

/** A document the browser opens, or one a page asks to have kept (`modules/shell/kept-pages.tsx`). */
const isKeptPage: RouteMatchCallback = (options) =>
  options.sameOrigin &&
  isPage(options.url) &&
  (options.request.destination === 'document' || options.event.type === 'message')

const serwist = new Serwist({
  // Serwist then waits for a page to say `SKIP_WAITING`.
  skipWaiting: false,
  clientsClaim: true,
  navigationPreload: true,
  runtimeCaching: [
    {
      method: 'POST',
      matcher: (options) => options.sameOrigin && options.url.pathname === '/share',
      handler: (options) => keepShared(options.request)
    },
    // A route of its own: the page that has just come is shown before the network is asked.
    {
      matcher: (options) => Boolean(isKeptPage(options)) && renewed.has(addressOf(options.request.url)),
      handler: showRenewed
    },
    { matcher: isKeptPage, handler: pages },
    // A document that is not kept still has the offline page to stand in for it.
    { matcher: (options) => options.sameOrigin && options.request.destination === 'document', handler: network },
    { matcher: (options) => options.sameOrigin && isAsset(options.url), handler: assets },
    { matcher: (options) => options.sameOrigin && options.url.pathname === '/_next/image', handler: artwork },
    { matcher: (options) => options.sameOrigin && KEPT_PICTURES.includes(options.url.pathname), handler: shell }
  ]
})

serwist.addEventListeners()

/** What a page says to the worker (`kept-pages.tsx`, `reader-language.tsx` and `app-update.tsx` in `modules/shell`). Serwist answers the rest. */
type PageMessage =
  | { type: 'FORGET_PAGES'; page?: string }
  | { type: 'LANGUAGE'; language: string }
  | { type: 'REVISION' }
  | { type: 'KEPT_FROM' }
  | { type: 'RENEW'; page: string; deployment: string }

self.addEventListener('message', (event) => {
  const message = event.data as PageMessage | undefined
  const answer = (value: unknown) => event.ports[0]?.postMessage(value)
  if (message?.type === 'FORGET_PAGES') {
    event.waitUntil(keptPages.forget(message.page))
  }
  if (message?.type === 'LANGUAGE') {
    // Of the two, the page can fail: without a network the reader has it in the language they had before.
    const path = offlinePathFor('/', message.language)
    event.waitUntil(Promise.allSettled([keepLanguage(message.language), offlinePages.keep(path, event)]))
  }
  if (message?.type === 'REVISION') {
    answer(revision)
  }
  if (message?.type === 'KEPT_FROM') {
    answer(event.source !== null && 'id' in event.source ? keptPages.shownIn(event.source.id) : undefined)
  }
  if (message?.type === 'RENEW') {
    const address = addressOf(new URL(message.page, location.origin).href)
    event.waitUntil(answerRenewal(address, message.deployment, event).then(answer))
  }
})
