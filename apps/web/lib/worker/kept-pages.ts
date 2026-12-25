import { assetKey, assetsOf, deploymentOf, mayKeep } from './rules.ts'

export const PAGES_CACHE = 'pages'
export const ASSETS_CACHE = 'assets'

interface KeptPagesOptions {
  /** Has a file of the build kept, or finds that it already is. */
  keepAsset: (url: string, event: ExtendableEvent) => Promise<unknown>
}

/** What a request remembers from its start to its answer. Serwist makes one for each. */
interface RequestState {
  switches?: number
  /** The kept page that was found for it, which the network's answer can still overtake. */
  found?: Response
}

interface Started {
  state?: RequestState
}

interface Answered extends Started {
  response: Response
}

interface Fetched extends Answered {
  request: Request
  event: Event
}

interface Found extends Started {
  cachedResponse?: Response | undefined
}

interface Responded extends Answered {
  event: Event
}

/**
 * The pages kept for later: a plugin for Serwist's strategy, and what a store switch does to them.
 *
 * One address is another page for each store (ADR 0048), and the store is a cookie this worker never reads. So the
 * pages kept are always of one store: a switch drops them all, and an answer to a request from before the switch is not
 * kept however late it comes.
 *
 * A page is kept with the scripts and styles it names, and is not shown without them. A page from an older deployment
 * is therefore either whole or not there, and the offline page is shown instead. The files come first and the page after
 * them, so a new copy that never becomes whole does not cost the reader the one they have.
 */
export class KeptPages {
  readonly #keepAsset: KeptPagesOptions['keepAsset']
  #switches = 0
  #dropped: Promise<unknown> = Promise.resolve()
  /** The tabs that were just given a kept page, and of which deployment, until the page in them asks. */
  readonly #shown = new Map<string, string>()

  constructor(options: KeptPagesOptions) {
    this.#keepAsset = options.keepAsset
  }

  /**
   * Drops every kept page: the reader's store is another. With an address, that page alone: it came for another store
   * than the rest, because the cookie was gone when it was asked for.
   */
  async forget(address?: string): Promise<void> {
    this.#switches += 1
    const dropping = address === undefined ? caches.delete(PAGES_CACHE) : this.#drop(address)
    this.#dropped = Promise.all([this.#dropped, dropping])
    await this.#dropped
  }

  /** Whether the page at an address can be shown without a network. */
  async has(address: string): Promise<boolean> {
    return (await this.find(address)) !== undefined
  }

  /**
   * The deployment of the page in a tab, where that was given from here and not from the network. It answers once, to the
   * page itself, which cannot tell: both are the same document to it, and Next takes the name out of it.
   */
  shownIn(clientId: string): string | undefined {
    const deployment = this.#shown.get(clientId)
    this.#shown.delete(clientId)

    return deployment
  }

  /** The page kept for an address where it is of another deployment than the one a reader has. */
  async newerThan(address: string, deployment: string): Promise<Response | undefined> {
    const page = await this.find(address)

    return page !== undefined && deploymentOf(await page.clone().text()) !== deployment ? page : undefined
  }

  readonly handlerWillStart = async (started: Started): Promise<void> => {
    if (started.state !== undefined) {
      started.state.switches = this.#switches
    }
  }

  /** Fails where the answer breaks off in the middle. */
  readonly cacheWillUpdate = async (fetched: Fetched): Promise<Response | null> => {
    await this.#dropped
    if (!this.#isCurrent(fetched) || !mayKeep(fetched.response)) {
      return null
    }
    await this.keepAssetsOf(fetched.response, fetched.event)
    if (!(await this.#isWhole(fetched.response)) && (await this.has(fetched.request.url))) {
      return null
    }
    // The store can have changed while the files came.
    await this.#dropped

    return this.#isCurrent(fetched) ? fetched.response : null
  }

  /** Has the files kept that a page names. One that cannot be had stops no other. */
  async keepAssetsOf(page: Response, event: Event): Promise<void> {
    const html = await page.clone().text()
    await Promise.allSettled(assetsOf(html).map((url) => this.#keepAsset(url, event as ExtendableEvent)))
  }

  readonly cachedResponseWillBeUsed = async (found: Found): Promise<Response | null> => {
    const page = found.cachedResponse

    if (page === undefined || !this.#isCurrent(found) || !(await this.#isWhole(page))) {
      return null
    }
    if (found.state !== undefined) {
      found.state.found = page
    }
    return page
  }

  /** Notes which tab gets a kept page. Only here is it known that the network did not answer while that was looked at. */
  readonly handlerWillRespond = async (responded: Responded): Promise<Response> => {
    const clientId = (responded.event as Partial<FetchEvent>).resultingClientId ?? ''
    if (clientId !== '' && responded.response === responded.state?.found) {
      this.#shown.set(clientId, deploymentOf(await responded.response.clone().text()))
    }
    return responded.response
  }

  /** The page kept for an address, if it is whole. */
  async find(address: string): Promise<Response | undefined> {
    await this.#dropped
    const page = await caches.match(address, { cacheName: PAGES_CACHE, ignoreVary: true })

    return page !== undefined && (await this.#isWhole(page)) ? page : undefined
  }

  async #drop(address: string): Promise<void> {
    const pages = await caches.open(PAGES_CACHE)
    await pages.delete(address, { ignoreVary: true })
  }

  #isCurrent(started: Started): boolean {
    return started.state?.switches === this.#switches
  }

  async #isWhole(page: Response): Promise<boolean> {
    const files = assetsOf(await page.clone().text())
    const kept = await Promise.all(
      files.map((file) =>
        caches.match(assetKey(new URL(file, location.origin).href), { cacheName: ASSETS_CACHE, ignoreVary: true })
      )
    )

    return kept.every((file) => file !== undefined)
  }
}
