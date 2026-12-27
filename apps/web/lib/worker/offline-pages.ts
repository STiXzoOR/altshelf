import { offlinePathFor } from '../offline-paths.ts'

export const OFFLINE_CACHE = 'offline'

interface OfflinePagesOptions {
  /** The version of the site they are of. */
  revision: string
  /** Has a page kept under its key, whole, or finds that it already is. */
  keepPage: (address: string, event: ExtendableEvent) => Promise<Response>
}

/**
 * The page that stands in for one a reader never opened, in the languages they have had the site in, which is mostly one.
 *
 * Not in Serwist's precache: it has the whole of its list fetched, so every reader asked for this page in all six
 * languages, on their first visit and after every new version.
 *
 * Each version of the worker has its own, because two are there at once while a new one waits.
 */
export class OfflinePages {
  readonly #revision: string
  readonly #keepPage: OfflinePagesOptions['keepPage']

  constructor(options: OfflinePagesOptions) {
    this.#revision = options.revision
    this.#keepPage = options.keepPage
  }

  /** What a page is kept under. */
  keyOf(address: string): string {
    const key = new URL(address)
    key.searchParams.set('revision', this.#revision)

    return key.href
  }

  /** Has the page at one of `offlinePathFor`'s paths kept. Fails where it cannot be had. */
  async keep(path: string, event: ExtendableEvent): Promise<void> {
    const answer = await this.#keepPage(new URL(path, location.origin).href, event)
    if (!answer.ok) {
      throw new Error(`${path} was answered with ${answer.status}`)
    }
  }

  /**
   * The page for an address that cannot be had: in the language it names, or else in the reader's own. A page in some
   * other language still says more than the browser's error.
   */
  async find(address: string, language: string | undefined): Promise<Response | undefined> {
    return (
      (await this.#match(offlinePathFor(new URL(address).pathname, language))) ??
      (await this.#match(offlinePathFor('/', language))) ??
      (await this.#any())
    )
  }

  /** Drops the pages of every other version. */
  async dropOld(): Promise<void> {
    const cache = await caches.open(OFFLINE_CACHE)
    const old = (await cache.keys()).filter((request) => this.keyOf(request.url) !== request.url)
    await Promise.all(old.map((request) => cache.delete(request, { ignoreVary: true })))
  }

  async #match(path: string): Promise<Response | undefined> {
    const key = this.keyOf(new URL(path, location.origin).href)

    return await caches.match(key, { cacheName: OFFLINE_CACHE, ignoreVary: true })
  }

  async #any(): Promise<Response | undefined> {
    const cache = await caches.open(OFFLINE_CACHE)
    const first = (await cache.keys())[0]

    return first && (await cache.match(first, { ignoreVary: true }))
  }
}
